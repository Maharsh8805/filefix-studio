import type { Phrases } from '@/lib/translate';

/** Interface text for the tools that have a Hindi page. Not yet read by a Hindi speaker. */
export const hindi: Phrases = {
  exact: {
    Settings: 'सेटिंग',
    Start: 'शुरू करें',
    'Start over': 'फिर से चुनें',
    Cancel: 'रद्द करें',
    'Show password': 'पासवर्ड दिखाएँ',
    Show: 'दिखाएँ',
    Hide: 'छिपाएँ',
    'Change settings': 'सेटिंग बदलें',
    'Process other files': 'दूसरी फ़ाइलें चुनें',
    'Process another file': 'दूसरी फ़ाइल चुनें',
    Processing: 'काम चल रहा है',
    Progress: 'कितना हुआ',
    Files: 'फ़ाइलें',
    'Add more files': 'और फ़ाइलें जोड़ें',
    Download: 'डाउनलोड करें',
    'Download all (ZIP)': 'सभी डाउनलोड करें (ZIP)',
    'Preparing ZIP…': 'ZIP बन रही है…',
    'The ZIP couldn’t be made. Download the files one at a time instead.':
      'ZIP नहीं बन सकी। फ़ाइलें एक-एक करके डाउनलोड करें।',
    'Fix it': 'ठीक करें',
    Result: 'नतीजा',
    Original: 'मूल फ़ाइल',
    'Compare original and result': 'मूल फ़ाइल और नतीजे की तुलना करें',
    'Loading preview…': 'झलक खुल रही है…',
    'Suggested tool': 'सुझाया गया टूल',
    'Your file is ready': 'आपकी फ़ाइल तैयार है',
    'This file couldn’t be processed': 'यह फ़ाइल तैयार नहीं हो सकी',
    '(optional)': '(ज़रूरी नहीं)',
    Waiting: 'इंतज़ार में',
    Working: 'काम जारी',
    Done: 'हो गया',
    Failed: 'नहीं हुआ',
    Requirements: 'शर्तें',
    Check: 'जाँच',
    'Your file': 'आपकी फ़ाइल',
    Required: 'ज़रूरी',
    Pass: 'सही',
    Fail: 'गलत',
    Risky: 'जोखिम',
    'You check': 'आप जाँचें',
    Format: 'फ़ॉर्मैट',
    'File size': 'फ़ाइल साइज़',
    Dimensions: 'लंबाई-चौड़ाई',
    Shape: 'आकार',
    DPI: 'DPI',
    Background: 'बैकग्राउंड',
    Rotation: 'दिशा',
    'Not recorded': 'दर्ज नहीं',
    Any: 'कोई भी',
    White: 'सफ़ेद',
    Light: 'हल्का',
    Upright: 'सीधी',
    'Stored sideways': 'आड़ी सेव है',
    'Check by eye': 'खुद देखें',
    'This is right on the limit. Websites count KB in two ways, and some would reject it.':
      'साइज़ ठीक सीमा पर है। वेबसाइटें KB दो तरह से गिनती हैं, इसलिए कुछ इसे अस्वीकार कर सकती हैं।',
    'It needs cropping. Resizing alone would stretch it.':
      'इसे क्रॉप करना होगा। सिर्फ़ साइज़ बदलने से तस्वीर खिंच जाएगी।',
    'It looks right here, but some websites would show it turned.':
      'यहाँ यह सीधी दिखती है, लेकिन कुछ वेबसाइटें इसे घुमाकर दिखा सकती हैं।',
    'Measure in': 'माप की इकाई',
    Pixels: 'पिक्सेल',
    Centimetres: 'सेंटीमीटर',
    Width: 'चौड़ाई',
    Height: 'ऊँचाई',
    'Minimum size': 'कम से कम साइज़',
    'Maximum size': 'ज़्यादा से ज़्यादा साइज़',
    'Save as': 'किस रूप में सेव करें',
    'White background, darker ink': 'सफ़ेद बैकग्राउंड, गहरी स्याही',
    'Removes shadows and paper colour.': 'परछाईं और काग़ज़ का रंग हटाता है।',
    'Trim empty space': 'खाली जगह हटाएँ',
    'Cuts close to the ink on every side.': 'हर तरफ़ से स्याही के पास तक काटता है।',
    'The form accepts up to': 'फ़ॉर्म में अधिकतम सीमा',
    'Another size': 'कोई और साइज़',
    'Turn pages into pictures if needed': 'ज़रूरत हो तो पेज को तस्वीर बनाएँ',
    'A last resort for small limits. Text in the new copy can’t be selected.':
      'बहुत छोटी सीमा के लिए आख़िरी उपाय। नई कॉपी में टेक्स्ट चुना नहीं जा सकेगा।',
    'Page size': 'पेज का साइज़',
    'US Letter': 'US लेटर',
    'Same as each image': 'तस्वीर के बराबर',
    Orientation: 'पेज की दिशा',
    'Match each image': 'तस्वीर के हिसाब से',
    Portrait: 'खड़ा',
    Landscape: 'आड़ा',
    Margin: 'हाशिया',
    None: 'नहीं',
    'Small (10 mm)': 'छोटा (10 मिमी)',
    'Normal (20 mm)': 'सामान्य (20 मिमी)',
    'If the form has a limit, the PDF is compressed to fit it.':
      'फ़ॉर्म में सीमा हो तो PDF को उतना छोटा किया जाएगा।',
    'Pages follow this order': 'पेज इसी क्रम में आएँगे',
    'Enter a number above 0.': '0 से बड़ी संख्या लिखें।',
    'That number is too large.': 'यह संख्या बहुत बड़ी है।',
    'The minimum must be below the maximum.': 'कम से कम साइज़, ज़्यादा से ज़्यादा साइज़ से छोटा होना चाहिए।',
    'Enter a DPI.': 'DPI लिखें।',
    'Enter 30 or more.': '30 या उससे ज़्यादा लिखें।',
    'Enter 1200 or less.': '1200 या उससे कम लिखें।',
    'Enter a size.': 'साइज़ लिखें।',
    'That size is too large.': 'यह साइज़ बहुत बड़ा है।',
    'Enter both a width and a height, or leave both empty.':
      'चौड़ाई और ऊँचाई दोनों लिखें, या दोनों खाली छोड़ें।',
    'Opening image…': 'तस्वीर खुल रही है…',
    'Rotate left': 'बाएँ घुमाएँ',
    'Rotate right': 'दाएँ घुमाएँ',
    'Flip horizontally': 'दाएँ-बाएँ पलटें',
    'Flip vertically': 'ऊपर-नीचे पलटें',
    Left: 'बाएँ से',
    Top: 'ऊपर से',
    'Keep the whole face inside the oval. It’s only a guide, so follow your form if it gives a face size.':
      'पूरा चेहरा अंडाकार घेरे के अंदर रखें। यह सिर्फ़ अंदाज़े के लिए है। फ़ॉर्म में चेहरे का साइज़ दिया हो तो वही मानें।',
    'Crop roughly around the ink. Leave out table edges, ruled lines and other writing.':
      'स्याही के आसपास मोटे तौर पर क्रॉप करें। मेज़ का किनारा, लाइनें और दूसरी लिखावट बाहर रखें।',
    'Your original was already the better file, so it’s unchanged.':
      'आपकी मूल फ़ाइल ही बेहतर थी, इसलिए उसे नहीं बदला गया।',
    'Transparent areas are now white, because JPG has no transparency.':
      'पारदर्शी हिस्से अब सफ़ेद हैं, क्योंकि JPG में पारदर्शिता नहीं होती।',
    'The selected area was smaller than this, so it was enlarged and may look soft.':
      'चुना हुआ हिस्सा इससे छोटा था, इसलिए उसे बड़ा किया गया। तस्वीर थोड़ी धुंधली लग सकती है।',
    'The picture alone was below the minimum, so blank data was added. It looks the same.':
      'तस्वीर कम से कम साइज़ से छोटी थी, इसलिए खाली डेटा जोड़ा गया। तस्वीर वैसी ही दिखती है।',
    'This is the largest version this format allows. Try a lower minimum.':
      'इस फ़ॉर्मैट में इससे बड़ी फ़ाइल नहीं बन सकती। कम से कम साइज़ घटाकर देखें।',
    'This is the smallest usable version. Try a larger target, or choose JPG or WEBP.':
      'इससे छोटी और काम की फ़ाइल नहीं बन सकती। बड़ा साइज़ लिखें या JPG चुनें।',
    'At these dimensions the file can’t go any smaller and still be readable. Check the KB limit and the dimensions on the form.':
      'इतनी लंबाई-चौड़ाई पर फ़ाइल और छोटी करने से साफ़ नहीं रहेगी। फ़ॉर्म में KB सीमा और लंबाई-चौड़ाई दोबारा देखें।',
    'This is the smallest usable version. Try a larger maximum.':
      'इससे छोटी और काम की फ़ाइल नहीं बन सकती। ज़्यादा से ज़्यादा साइज़ बढ़ाकर देखें।',
    'The writing is very small at this size. Check that you can read it before you submit.':
      'इस साइज़ में लिखावट बहुत छोटी है। जमा करने से पहले देख लें कि वह पढ़ी जा सकती है।',
    'No writing was found, so the edges weren’t trimmed.':
      'कोई लिखावट नहीं मिली, इसलिए किनारे नहीं काटे गए।',
    'Your original is already as small as this tool can make it, so it’s unchanged.':
      'यह टूल आपकी मूल फ़ाइल को और छोटा नहीं कर सकता, इसलिए उसे नहीं बदला गया।',
    'Only unused data was removed, so every page looks exactly the same.':
      'सिर्फ़ बेकार डेटा हटाया गया है, इसलिए हर पेज बिल्कुल पहले जैसा है।',
    'To get this small, each page became a picture. Text can’t be selected or searched, and links and form fields no longer work.':
      'इतना छोटा करने के लिए हर पेज को तस्वीर बनाया गया। अब टेक्स्ट चुना या खोजा नहीं जा सकता, और लिंक व फ़ॉर्म के खाने काम नहीं करेंगे।',
    'This is the smallest version that is still readable. Try a larger target, or split the document.':
      'इससे छोटी फ़ाइल पढ़ने लायक नहीं रहेगी। बड़ा साइज़ चुनें या दस्तावेज़ को बाँट दें।',
    'To go smaller, turn on “Turn pages into pictures if needed”.':
      'और छोटा करने के लिए “ज़रूरत हो तो पेज को तस्वीर बनाएँ” चालू करें।',
    'This document was digitally signed. The signature isn’t valid on the new copy.':
      'इस दस्तावेज़ पर डिजिटल हस्ताक्षर थे। नई कॉपी में वे मान्य नहीं हैं।',
    'This is the smallest version that is still readable. Try fewer pages.':
      'इससे छोटी फ़ाइल पढ़ने लायक नहीं रहेगी। कम पेज रखकर देखें।',
    'Loading engine': 'टूल खुल रहा है',
    'Opening image': 'तस्वीर खुल रही है',
    'Cleaning the background': 'बैकग्राउंड साफ़ हो रहा है',
    Resizing: 'साइज़ बदल रहा है',
    'Finding the best quality': 'सबसे अच्छी क्वालिटी ढूँढी जा रही है',
    'Opening PDF': 'PDF खुल रही है',
    'Removing unused data': 'बेकार डेटा हट रहा है',
    'Compressing pictures': 'तस्वीरें छोटी हो रही हैं',
    'Turning pages into pictures': 'पेज तस्वीर बन रहे हैं',
    'Saving PDF': 'PDF सेव हो रही है',
    'This file is empty. Check that it finished downloading or copying, then try again.':
      'यह फ़ाइल खाली है। देखें कि वह पूरी डाउनलोड या कॉपी हुई है, फिर दोबारा कोशिश करें।',
    'This file is too large for your device to process. Try a smaller file, or use a desktop browser.':
      'यह फ़ाइल आपके डिवाइस के लिए बहुत बड़ी है। छोटी फ़ाइल चुनें या कंप्यूटर पर कोशिश करें।',
    'This image has too many pixels for your device’s memory. Try a desktop browser.':
      'इस तस्वीर में आपके डिवाइस की मेमोरी के लिए बहुत ज़्यादा पिक्सेल हैं। कंप्यूटर पर कोशिश करें।',
    'That output size is too large. Choose smaller dimensions.':
      'यह साइज़ बहुत बड़ा है। लंबाई-चौड़ाई कम करें।',
    'This tool can’t open that type of file. Check the list of accepted formats.':
      'यह टूल इस तरह की फ़ाइल नहीं खोल सकता। ऊपर दिए गए फ़ॉर्मैट देखें।',
    'This file looks damaged or incomplete. Try another copy of it.':
      'यह फ़ाइल ख़राब या अधूरी लगती है। इसकी दूसरी कॉपी आज़माएँ।',
    'This PDF is locked with a password. Remove the password with our PDF Unlocker first, then use that copy.':
      'इस PDF पर पासवर्ड लगा है। पहले हमारे PDF Unlocker से पासवर्ड हटाएँ, फिर वह कॉपी चुनें।',
    'Your browser can’t create this format. Choose another one, or use the latest Chrome or Edge.':
      'आपका ब्राउज़र यह फ़ॉर्मैट नहीं बना सकता। दूसरा फ़ॉर्मैट चुनें या नया Chrome या Edge इस्तेमाल करें।',
    'Your browser is missing a feature this tool needs. Update it, or try the latest Chrome, Edge, Firefox or Safari.':
      'आपके ब्राउज़र में इस टूल के लिए ज़रूरी सुविधा नहीं है। उसे अपडेट करें या नया Chrome, Edge, Firefox या Safari इस्तेमाल करें।',
    'Part of the tool didn’t load. Check your connection and try again.':
      'टूल का एक हिस्सा नहीं खुला। इंटरनेट कनेक्शन देखें और दोबारा कोशिश करें।',
    'Something went wrong with this file, possibly because your device ran out of memory. Close other tabs and try again, or try a smaller file.':
      'इस फ़ाइल में कुछ गड़बड़ हुई, शायद डिवाइस की मेमोरी भर गई। दूसरे टैब बंद करके दोबारा कोशिश करें, या छोटी फ़ाइल चुनें।',
    'Cancelled.': 'रद्द किया गया।',
  },
  patterns: [
    [/^Processing (\d+) of (\d+)$/, '$2 में से फ़ाइल $1 पर काम चल रहा है'],
    [/^Your (\d+) files are ready$/, 'आपकी $1 फ़ाइलें तैयार हैं'],
    [/^All (\d+) files are ready$/, 'सभी $1 फ़ाइलें तैयार हैं'],
    [/^(\d+) of (\d+) files are ready$/, '$2 में से $1 फ़ाइलें तैयार हैं'],
    [/^Add at least (\d+) files to continue\.$/, 'आगे बढ़ने के लिए कम से कम $1 फ़ाइलें चुनें।'],
    [/^Yes, under (.+)$/, 'हाँ, $1 से कम'],
    [/^Not under (.+)$/, '$1 से कम नहीं'],
    [/^Yes, between (.+) and (.+)$/, 'हाँ, $1 से $2 के बीच'],
    [/^Not between (.+) and (.+)$/, '$1 से $2 के बीच नहीं'],
    [/^\(was (.+), (\d+)% smaller\)$/, '(पहले $1, अब $2% छोटी)'],
    [/^\(was (.+)\)$/, '(पहले $1)'],
    [
      /^Reduced to (.+) pixels to reach the target size\.$/,
      'साइज़ सीमा में लाने के लिए तस्वीर को $1 पिक्सेल किया गया।',
    ],
    [/^Up to (.+)$/, '$1 तक'],
    [/^At least (.+)$/, 'कम से कम $1'],
    [/^([\d.]+) to ([\d.]+) KB$/, '$1 से $2 KB'],
    [/^(.+) or (JPG|PNG|PDF)$/, '$1 या $2'],
    [/^(\d+) pages?$/, '$1 पेज'],
    [/^Page (\d+)$/, 'पेज $1'],
    [/^Encoding (\w+)$/, '$1 फ़ाइल बन रही है'],
    [/^Adding image (\d+) of (\d+)$/, '$2 में से तस्वीर $1 जुड़ रही है'],
    [/^Download (.+)$/, '$1 डाउनलोड करें'],
    [/^Move (.+) up$/, '$1 को ऊपर करें'],
    [/^Move (.+) down$/, '$1 को नीचे करें'],
    [/^Remove (.+)$/, '$1 को हटाएँ'],
  ],
};
