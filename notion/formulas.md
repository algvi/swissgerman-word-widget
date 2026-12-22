# Notion setup for the German Word Library widget

Two databases, linked to each other. Names and column types must match exactly, because the widget writes to them by name.

## 1. Database "German words"

Import `german-words.csv` (Notion: new page, Import, CSV). Then check the column types:

| Column | Type |
|---|---|
| Word | Title |
| English | Text |
| Swiss German | Text |
| German sentence | Text |
| Swiss sentence | Text |
| English sentence | Text |
| No | Number (1 to 1464, the order new words come up) |

Add these columns after you have created the answers database (step 2):

| Column | Type |
|---|---|
| Added | Created time |
| Answers | Relation to "German answers" (created for you by step 2) |
| Known in a row | Formula, below |
| Due | Formula, below |
| Slot | Formula, below |
| Status | Formula, below |

### Known in a row
How many Know answers came in a row since the last Don't know. 4 means known for good.

```
if(empty(prop("Answers")), 0, let(a, prop("Answers").sort(current.prop("Created")), let(dk, a.filter(format(current.prop("Result")) != "Know").last(), a.filter(and(format(current.prop("Result")) == "Know", or(empty(dk), dateBetween(current.prop("Created"), dk.prop("Created"), "seconds") > 0))).length())))
```

### Due
When the word comes back: 1 day after Don't know, then 2, 7 and 14 days after each Know.

```
if(empty(prop("Answers")), now(), parseDate(formatDate(dateAdd(prop("Answers").sort(current.prop("Created")).last().prop("Created"), ifs(prop("Known in a row") == 0, 1, prop("Known in a row") == 1, 2, prop("Known in a row") == 2, 7, 14), "days"), "YYYY-MM-DD")))
```

### Slot
The order the widget reads. Change `2026-12-20` (twice) to the day you start, in the form YYYY-MM-DD.

- -1: comes first today (a word you added yourself and have not answered, or a word that is due again)
- 0, 1, 2 ...: a new word of today, tomorrow, and so on (38 days round)
- 500: waiting for its next day
- 999: known for good

```
if(empty(prop("Answers")), if(dateBetween(prop("Added"), parseDate("2026-12-20"), "hours") > 0, -1, mod(ceil(if(empty(prop("No")), 1481, prop("No")) / 40) - 1 - mod(dateBetween(dateAdd(now(), 1, "hours"), parseDate("2026-12-20"), "days") + 1, 38) + 38, 38)), if(prop("Known in a row") >= 4, 999, if(dateBetween(dateAdd(now(), 1, "hours"), prop("Due"), "minutes") >= 0, -1, 500)))
```

### Status
What you tapped last, so you can see it in the table.

```
if(empty(prop("Answers")), "", format(prop("Answers").sort(current.prop("Created")).last().prop("Result")))
```

### View "Widget today"
Add a table view named "Widget today". Sort by Slot ascending, then No ascending. Show Word, English, Swiss German and the three sentences. This view is the one the widget reads.

## 2. Database "German answers"

One row for every Know or Don't know tap.

| Column | Type |
|---|---|
| Answer | Title |
| Created | Created time |
| Result | Select with two options: Know, Don't know |
| Word | Relation to "German words" (turn on "Show on German words", and name that column Answers) |
