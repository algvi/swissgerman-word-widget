# German Word Library

<img width="3000" height="1350" alt="image" src="https://github.com/user-attachments/assets/7f37cbd6-327e-46e1-860a-b8bc20006380" />


An iPhone Home Screen and Lock Screen widget for the Claude app that teaches German words.

- 40 new words a day, a different batch each day, with a button for the next 40
- Each word shows its English meaning, the Swiss German form, and an example sentence in German, Swiss German and English
- Know / Don't know taps are saved to your own Notion
- Words you don't know come back the next day until you know them. A word you know comes back 3 more times (after 2, 7 and 14 days) and then retires
- Words you add yourself come first, until you answer them
- 1,464 words and phrases included in `notion/german-words.csv`, with some sports and everyday phrases

## What you need

- An iPhone or iPad with iOS 26.4 or later and the newest Claude app
- A Notion account, connected to Claude (Claude settings, Connectors)

## Set it up

1. **Notion.** Follow `notion/formulas.md`. You import `notion/german-words.csv`, create a second database for the answers, and add four formulas and one view.
2. **Widget.** Open a new chat in the Claude app and send the text in `prompt.md`, together with the contents of `widget.js` and `widget.json`.
3. In `widget.js`, two lines near the top need your own Notion values (`VIEW` and `ANSWERS`). Claude will ask you for them, or you can paste them in yourself:
   - `VIEW`: the link of your "Widget today" view
   - `ANSWERS`: the ID of your "German answers" data source
4. Add the widget: touch and hold the Home Screen, tap Edit, Add Widget, choose Claude, then pick this widget. The first time, tap Allow when it asks to use Notion.

## Notes

- The widget only reads your "Widget today" view and only writes rows into "German answers". It sends nothing anywhere else.
- Swiss German is Zurich dialect, written the way people say it. Spelling varies a lot in Swiss German, so treat it as a guide.
- The word list was written with Claude's help. Some words may need a native check.
- No license is chosen yet. Add one before you reuse this code.
