# The words of the pages in Amharic and Afaan Oromo

`am.js` and `om.js` hold the owner's pages, guides and emails. The key is the English text as it stands in the pages, and the value is what people read. `node scripts/words.js` says what is missing or no longer used. A test fails when a text has no translation, or when a number, a tag or a name is lost.

The chat box that customers see has its own words in `src/lang.js`.

An AI wrote these words, and another AI translated them back without seeing the English. **No person has checked them.** A native speaker should read them before many shops use the app.

## Rules

- Translate what is meant, not word for word. Short and natural, the way a careful shop assistant would say it.
- Always the polite form: `እርስዎ` in Amharic, `isin` in Afaan Oromo, in every text and on every button.
- One fixed word for each idea, from the list below. When a text names a button or a page, use exactly the words of that button or page.
- `{1}`, `{2}` are values, and `<1>…</1>` is a part in bold or a link. All of them stay, in the order the language needs.
- Digits stay 0 to 9. In Afaan Oromo there is one apostrophe: `'`.
- Names stay as they are: Telegram, Polar, WordPress, Facebook, @BotFather, AM, PM.

## Fixed words

| English | Amharic | Afaan Oromo |
|---|---|---|
| shop | ሱቅ | suuqii |
| customer | ደንበኛ | maamila |
| visitor (of the chat) | ጎብኚ | daawwataa |
| chat | ውይይት | haasaa |
| chat box | የውይይት ሳጥን | saanduqa haasaa |
| fact (something the owner wrote down) | መረጃ | odeeffannoo |
| subject (of a fact) | ርዕስ | mata-duree |
| question | ጥያቄ | gaaffii |
| answer, reply | መልስ | deebii |
| request (an order, or a day somebody asks for) | ትዕዛዝ | ajaja |
| product | ዕቃ | meeshaa |
| size or kind | መጠን ወይም ዓይነት | hamma yookaan gosa |
| sold out | አልቋል | dhumateera |
| to confirm | ማረጋገጥ | mirkaneessuu |
| to pass on to somebody | ማስተላለፍ | dabarsuu |
| post (on a channel) | ልጥፍ | maxxansa |
| to plan a post, planned | ማቀድ፣ የታቀደ | karoorsuu, karoorfame |
| draft | ረቂቅ | wixinee |
| reminder | አስታዋሽ | yaadachiisa |
| channel | ቻናል | chaanaalii |
| group | ቡድን | garee |
| bot | ቦት | bootii |
| token | ቶክን | tookinii |
| link | ሊንክ | liinkii |
| website | ድረ-ገጽ | marsariitii |
| page | ገጽ | fuula |
| email | ኢሜይል | imeelii |
| account | መለያ | akkaawuntii |
| password | የይለፍ ቃል | jecha iccitii |
| code | ኮድ | koodii |
| plan (what an owner pays for) | ጥቅል | paakeejii |
| free trial | ነጻ ሙከራ | yaalii bilisaa |
| payment, to pay | ክፍያ፣ መክፈል | kaffaltii, kaffaluu |
| card (for paying) | ካርድ | kaardii |
| to cancel a plan | ማቋረጥ | addaan kutuu |
| to delete | መሰረዝ | haquu |
| to remove | ማስወገድ | haquu |
| to save | ማስቀመጥ | olkaa'uu |
| to change | መቀየር | jijjiiruu |
| to press | መጫን | tuquu |
| to connect | ማገናኘት | walqunnamsiisuu |
| to sign in, to sign out | መግባት፣ መውጣት | seenuu, ba'uu |
| to sign up | መመዝገብ | galmaa'uu |
| settings | ቅንብሮች | qindaa'inoota |
| report | ሪፖርት | gabaasa |
| home (the first page) | መነሻ | fuula jalqabaa |
| guide | መመሪያ | qajeelfama |
| help | እገዛ | gargaarsa |
| photo | ፎቶ | suuraa |
| poster | ፖስተር | poostarii |
| time zone | የሰዓት ሰቅ | godina yeroo |
| AI | AI | AI |
