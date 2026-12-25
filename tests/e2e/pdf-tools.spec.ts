import AxeBuilder from '@axe-core/playwright';
import { PDFDocument, StandardFonts, rgb } from '@cantoo/pdf-lib';
import { expect, test, type Page } from '@playwright/test';
import { makePng, pngFile } from '../fixtures/images';
import { READY, choose, download, fromDisk, start } from './helpers';

const upload = (name: string, buffer: Buffer) => ({ name, mimeType: 'application/pdf', buffer });

/** Pages with real text in a font the PDF doesn't include, plus an optional photo. */
async function makePdf(name: string, pages: number, { photo = false, width = 595 } = {}) {
  const document = await PDFDocument.create();
  const font = await document.embedFont(StandardFonts.Helvetica);
  const picture = photo ? await document.embedPng(makePng(700, 500)) : null;
  for (let number = 1; number <= pages; number++) {
    const page = document.addPage([width, 842]);
    page.drawRectangle({ x: 0, y: 742, width, height: 100, color: rgb(1, 0, 0) });
    page.drawText(`${name} ${number}`, { font, size: 48, x: 40, y: 600 });
    if (picture) page.drawImage(picture, { x: 40, y: 100, width: 500, height: 357 });
  }
  return upload(name, Buffer.from(await document.save()));
}

/** Counts red and dark pixels, to prove a page was really drawn. */
async function inkIn(page: Page, selector: string) {
  return page.locator(selector).evaluate((element) => {
    const source = element as HTMLCanvasElement | HTMLImageElement;
    const canvas = document.createElement('canvas');
    canvas.width = 200;
    canvas.height = 283;
    const context = canvas.getContext('2d')!;
    context.drawImage(source, 0, 0, 200, 283);
    const { data } = context.getImageData(0, 0, 200, 283);
    let red = 0;
    let dark = 0;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i]! > 200 && data[i + 1]! < 80) red++;
      if (data[i]! < 90 && data[i + 1]! < 90 && data[i + 2]! < 90) dark++;
    }
    return { red, dark };
  });
}

test('compresses a PDF to a target, keeps its text and shows the pages', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  const requests: string[] = [];
  page.on('request', (request) => requests.push(`${request.method()} ${request.url()}`));

  const original = await makePdf('report.pdf', 2, { photo: true });
  expect(original.buffer.length).toBeGreaterThan(300_000);
  await choose(page, '/pdf/compress-to-100kb', original);
  await expect(page.getByLabel('Maximum size')).toHaveValue('100');
  await start(page, READY);
  await expect(page.getByText('Yes, under 100 KB')).toBeVisible();
  await expect(page.getByText('each page became a picture')).toHaveCount(0);

  const preview = page.getByRole('img', { name: 'Page 1' });
  await expect(preview).toBeVisible();
  await expect(page.getByRole('img', { name: 'Page 2' })).toBeVisible();
  const { red, dark } = await inkIn(page, 'canvas[aria-label="Page 1"]');
  expect(red).toBeGreaterThan(4000);
  expect(dark).toBeGreaterThan(100);

  const file = await download(page, 'Download report-compressed.pdf');
  expect(file.kind).toBe('pdf');
  expect(file.bytes.length).toBeLessThanOrEqual(100_000);
  expect((await PDFDocument.load(file.bytes)).getPageCount()).toBe(2);

  const local = /^(GET|HEAD) (blob:)?http:\/\/127\.0\.0\.1:/;
  expect(requests.filter((request) => !local.test(request))).toEqual([]);
  expect(errors).toEqual([]);
});

/** Thousands of lines and no pictures, so only redrawing the page can make it much smaller. */
async function makeDrawing() {
  const document = await PDFDocument.create();
  const page = document.addPage([595, 842]);
  let seed = 5;
  const next = (max: number) => ((seed = (seed * 16807) % 2147483647) % (max * 1000)) / 1000;
  for (let i = 0; i < 6000; i++) {
    const start = { x: next(590), y: next(840) };
    page.drawLine({ start, end: { x: start.x + next(9), y: start.y + next(9) }, thickness: 0.4 });
  }
  return upload('drawing.pdf', Buffer.from(await document.save()));
}

test('turns pages into pictures only when allowed, and says so', async ({ page }) => {
  const drawing = await makeDrawing();
  expect(drawing.buffer.length).toBeGreaterThan(110_000);
  await choose(page, '/pdf/compress', drawing);
  await page.getByLabel('Maximum size').fill('90');
  await page.getByLabel('Turn pages into pictures if needed').uncheck();
  await start(page, READY);
  await expect(page.getByText('Not under 90 KB')).toBeVisible();
  await expect(page.getByText('To go smaller, turn on')).toBeVisible();

  await page.getByRole('button', { name: 'Change settings' }).click();
  await page.getByLabel('Turn pages into pictures if needed').check();
  await start(page, READY);
  await expect(page.getByText('Yes, under 90 KB')).toBeVisible();
  await expect(page.getByText('each page became a picture')).toBeVisible();
});

test('can be cancelled and started again', async ({ page }) => {
  await choose(page, '/pdf/to-jpg', await makePdf('long.pdf', 30));
  await page.getByLabel('Image size').selectOption('300');
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.getByRole('heading', { name: 'Settings', exact: true })).toBeVisible();
  await page.getByLabel('Image size').selectOption('96');
  await start(page, 'Your 30 files are ready');
});

test('merges files in the chosen order', async ({ page }) => {
  const files = [
    await makePdf('a.pdf', 1, { width: 300 }),
    await makePdf('b.pdf', 2, { width: 400 }),
    await makePdf('c.pdf', 1, { width: 500 }),
  ];
  await choose(page, '/pdf/merge', files);
  const list = page.getByRole('list', { name: 'Files' }).getByRole('listitem');
  await page.getByRole('button', { name: 'Move b.pdf up' }).click();
  await expect(list).toContainText(['b.pdf', 'a.pdf', 'c.pdf']);

  const drag = async (row: number, target: number) => {
    const handle = list.nth(row).getByTestId('drag-handle');
    await handle.scrollIntoViewIfNeeded();
    const from = (await handle.boundingBox())!;
    const to = (await list.nth(target).boundingBox())!;
    await page.mouse.move(from.x + 10, from.y + 10);
    await page.mouse.down();
    await page.mouse.move(to.x + 30, to.y + 20, { steps: 8 });
    await page.mouse.up();
  };
  await drag(0, 2);
  await expect(list).toContainText(['a.pdf', 'c.pdf', 'b.pdf']);
  await drag(2, 0);
  await expect(list).toContainText(['b.pdf', 'a.pdf', 'c.pdf']);
  await drag(2, 0);
  await expect(list).toContainText(['c.pdf', 'b.pdf', 'a.pdf']);

  await start(page, READY);
  await expect(page.getByText('4 pages · from 3 files')).toBeVisible();
  const { bytes } = await download(page, 'Download c-merged.pdf');
  const merged = await PDFDocument.load(bytes);
  expect(merged.getPages().map((p) => p.getWidth())).toEqual([500, 400, 400, 300]);
});

test('explains what is wrong with a merge', async ({ page }) => {
  const good = await makePdf('good.pdf', 1);
  await choose(page, '/pdf/merge', good);
  await expect(page.getByText('Add at least 2 files')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Start', exact: true })).toBeDisabled();
  await page
    .getByLabel('Add more files')
    .setInputFiles(upload('bad.pdf', Buffer.from('%PDF-1.4 x')));
  await start(page, 'This file couldn’t be processed');
  await expect(page.getByText('bad.pdf')).toBeVisible();
  await expect(page.getByText('damaged or incomplete')).toBeVisible();
});

test('draws each page as a JPG', async ({ page }) => {
  await choose(page, '/pdf/to-jpg', await makePdf('book.pdf', 3));
  await page.getByLabel('Image size').selectOption('96');
  await start(page, 'Your 3 files are ready');
  await expect(page.getByText('793 × 1122').first()).toBeVisible();
  const zip = await download(page, 'Download all (ZIP)');
  expect(zip.bytes.toString('latin1')).toContain('book-page-3.jpg');
  expect((await download(page, 'Download book-page-1.jpg')).kind).toBe('jpg');
  const { red, dark } = await inkIn(page, 'li:first-child > div img');
  expect(red).toBeGreaterThan(4000);
  expect(dark).toBeGreaterThan(100);
});

test('refuses locked and damaged PDFs politely', async ({ page }) => {
  const document = await PDFDocument.create();
  document.addPage();
  document.encrypt({ userPassword: 'secret', ownerPassword: 'owner' });
  await choose(page, '/pdf/to-jpg', upload('locked.pdf', Buffer.from(await document.save())));
  await start(page, 'This file couldn’t be processed');
  await expect(page.getByText('locked with a password')).toBeVisible();
});

test('puts images of every kind into one PDF', async ({ page }) => {
  await choose(page, '/pdf/jpg-to-pdf', [
    pngFile('wide.png', 400, 200),
    { ...pngFile('tall.png', 100, 300) },
  ]);
  await page
    .getByLabel('Add more files')
    .setInputFiles(await fromDisk('tests/fixtures/gradient.heic'));
  await start(page, READY);
  await expect(page.getByRole('img', { name: 'Page 3' })).toBeVisible();
  const { bytes } = await download(page, 'Download wide.pdf');
  const pages = (await PDFDocument.load(bytes)).getPages();
  expect(pages.map((p) => p.getWidth() > p.getHeight())).toEqual([true, false, true]);
});

test('ordering and results are accessible and fit 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  const check = async () => {
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  };
  await choose(page, '/pdf/merge', [
    await makePdf('a-long-file-name-from-a-scanner.pdf', 1),
    await makePdf('b.pdf', 1),
  ]);
  await check();
  await start(page, READY);
  await expect(page.getByRole('img', { name: 'Page 2' })).toBeVisible();
  await check();
});

/** Page widths, less 100, to show which pages are left and in what order. */
async function pagesOf(bytes: Buffer) {
  const pages = (await PDFDocument.load(bytes)).getPages();
  return pages.map((page) => [page.getWidth() - 100, page.getRotation().angle]);
}
async function numberedPdf(pages: number) {
  const document = await PDFDocument.create();
  for (let i = 1; i <= pages; i++) document.addPage([100 + i, 140]);
  return upload('pages.pdf', Buffer.from(await document.save()));
}

test('extracts pages, and explains wrong page numbers', async ({ page }) => {
  await choose(page, '/pdf/split', await numberedPdf(5));
  await page.getByLabel('Pages').fill('one');
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await expect(page.getByText('Write pages like this: 1-3, 5')).toBeVisible();
  await page.getByLabel('Pages').fill('2-3, 5');
  await start(page, READY);
  const file = await download(page, 'Download pages-extract.pdf');
  expect(await pagesOf(file.bytes)).toEqual([
    [2, 0],
    [3, 0],
    [5, 0],
  ]);
  await page.getByRole('button', { name: 'Change settings' }).click();
  await page.getByLabel('Split into').selectOption('Files of equal length');
  await page.getByLabel('Pages in each file').fill('2');
  await start(page, 'Your 3 files are ready');
});

test('rotates PDF pages', async ({ page }) => {
  await choose(page, '/pdf/rotate', await numberedPdf(3));
  await page.getByRole('button', { name: 'Turn all pages' }).click();
  await page.getByRole('button', { name: 'Turn page 2' }).click();
  await start(page, READY);
  const file = await download(page, 'Download pages-rotated.pdf');
  expect(await pagesOf(file.bytes)).toEqual([
    [1, 90],
    [2, 180],
    [3, 90],
  ]);
});

test('reorders and removes PDF pages', async ({ page }) => {
  await choose(page, '/pdf/organize', await numberedPdf(4));
  await expect(page.getByRole('img', { name: 'Page 4' })).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations).toEqual([]);
  await page.getByRole('button', { name: 'Remove page 2' }).click();
  await page.getByRole('button', { name: 'Move page 3 earlier' }).click();
  await expect(page.getByText('3 of 4 pages kept')).toBeVisible();

  await page.getByRole('list', { name: 'Pages' }).evaluate((list) => list.scrollIntoView());
  const from = (await page.locator('[data-page="3"] [data-testid=drag-page]').boundingBox())!;
  const to = (await page.locator('[data-page="2"]').boundingBox())!;
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 12 });
  await page.mouse.up();
  await start(page, READY);
  const file = await download(page, 'Download pages-organised.pdf');
  expect(await pagesOf(file.bytes)).toEqual([
    [4, 0],
    [3, 0],
    [1, 0],
  ]);
});

test('prints page numbers and leaves the cover alone', async ({ page }) => {
  await choose(page, '/pdf/page-numbers', await makePdf('project.pdf', 3));
  await page.getByLabel('Numbers look like').selectOption('Page 3 of 12');
  await page.getByLabel('Text size').selectOption('Large');
  await page.getByLabel('Leave the first page without a number').check();
  await start(page, READY);
  const ink = async (number: number) =>
    (await inkIn(page, `canvas[aria-label="Page ${number}"]`)).dark;
  await expect(page.getByRole('img', { name: 'Page 3' })).toBeVisible();
  expect(await ink(2)).toBeGreaterThan(await ink(1));
  const file = await download(page, 'Download project-numbered.pdf');
  expect((await PDFDocument.load(file.bytes)).getPageCount()).toBe(3);
});

test('prints a Hindi watermark over every page', async ({ page }) => {
  await choose(page, '/pdf/watermark', await makePdf('letter.pdf', 2));
  await page.getByLabel('Words to print').fill('');
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await expect(page.getByText('Enter some words.')).toBeVisible();
  await page.getByLabel('Words to print').fill('केवल प्रवेश के लिए');
  await page.getByLabel('Strength').fill('100');
  await page.getByLabel('Repeat all over the page').check();
  await start(page, READY);
  await expect(page.getByRole('img', { name: 'Page 2' })).toBeVisible();
  // Red words below the red band that every test page has at its top.
  const red = await page.locator('canvas[aria-label="Page 2"]').evaluate((element) => {
    const canvas = element as HTMLCanvasElement;
    const top = Math.round(canvas.height * 0.3);
    const { data } = canvas
      .getContext('2d')!
      .getImageData(0, top, canvas.width, canvas.height - top);
    let count = 0;
    for (let i = 0; i < data.length; i += 4) if (data[i]! > 150 && data[i + 1]! < 120) count++;
    return count / (data.length / 4);
  });
  expect(red).toBeGreaterThan(0.01);
});

test('locks a PDF, and opens it again only with the right password', async ({ page }) => {
  const password = 'mango train 42';
  await choose(page, '/pdf/protect', await makePdf('slip.pdf', 2));
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await expect(page.getByText('Enter a password.')).toBeVisible();
  const field = page.locator('#setting-password');
  await field.fill(password);
  await expect(field).toHaveAttribute('type', 'password');
  await page.getByRole('button', { name: 'Show password' }).click();
  await expect(field).toHaveAttribute('type', 'text');
  await start(page, READY);
  await expect(page.getByText('Something else to do with it?')).toHaveCount(0);
  const locked = await download(page, 'Download slip-locked.pdf');
  await expect(PDFDocument.load(locked.bytes)).rejects.toThrow(/encrypted/);

  await choose(page, '/pdf/unlock', upload('slip-locked.pdf', locked.bytes));
  await field.fill('mango');
  await start(page, 'This file couldn’t be processed');
  await expect(page.getByText('That password doesn’t open this PDF')).toBeVisible();
  await page.getByRole('button', { name: 'Change settings' }).click();
  await field.fill(password);
  await start(page, READY);
  await expect(page.getByRole('img', { name: 'Page 2' })).toBeVisible();
  const unlocked = await download(page, 'Download slip-locked-unlocked.pdf');
  expect((await PDFDocument.load(unlocked.bytes)).getPageCount()).toBe(2);
});

test('takes the words out of a PDF, and explains when there are none', async ({ page }) => {
  await choose(page, '/pdf/to-text', await makePdf('notes.pdf', 2));
  await page.getByLabel('Write the page number above each page').check();
  await start(page, READY);
  await expect(page.getByLabel('Text from the PDF')).toContainText('--- Page 2 ---');
  const file = await download(page, 'Download notes.txt');
  expect(file.bytes.toString('utf8')).toBe(
    '--- Page 1 ---\nnotes.pdf 1\n\n--- Page 2 ---\nnotes.pdf 2',
  );

  const scan = await PDFDocument.create();
  scan.addPage().drawImage(await scan.embedPng(makePng(300, 200)));
  await choose(page, '/pdf/to-text', upload('scan.pdf', Buffer.from(await scan.save())));
  await start(page, 'This file couldn’t be processed');
  await expect(page.getByText('It is probably a scan')).toBeVisible();
});
