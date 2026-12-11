# Duels and league – plan (9 Dec 2026)

An optional competition for pupils in the English exercises: **duels** (one pupil challenges another) and a **league**
(points from exercises). Only pupils who sign up take part; other pupils see them only under a **nickname**.

## Decisions of the teacher (9 Dec 2026)

- Kinds: **duel** and **league / leaderboard** (no live class battle).
- Others see a **nickname** only; the teacher sees the real names.
- Who plays: the **whole school** (every pupil who signed up).
- Questions: **both** – the questions of a unit (quiz, gap, unit test) and vocabulary.

## 1. Taking part (on the exercise page)

- A card "⚔️ Duels and league" on the exercise page (pupils signed in with the school account).
- "Join": the pupil picks a **nickname** (3–16 letters/digits, no spaces at the start or end; a list of forbidden words; not the
  same as another pupil's). It is **shown to others at once**; the teacher can change or remove it at any time (decision 9 Dec).
- "Leave": the pupil stops taking part; their nickname disappears from the lists at once; past duels stay only as "a former player".
- Nobody can be challenged or listed without having joined.

## 2. Duel

1. The challenger chooses an opponent from the list of players (nickname, grade only – e.g. "Zvezda77 · 7th grade") and a set of
   questions: **a unit of a book** (any book, so a 6th grader can challenge someone with Project 1 Unit 2) or an **Extra
   practice topic** by level (fits every grade), and the kind: **vocabulary** or **mixed** (quiz + gap + unit test questions).
2. The challenger plays first: **10 questions**, the same order for both (fixed by the duel's number), a timer per question.
3. The opponent sees "⚔️ Zvezda77 challenges you: Project 2 · Unit 3 · vocabulary" and **accepts or declines**. Accept → plays the
   same 10 questions. They have **2 days**; otherwise the duel expires (no winner, no loss).
4. Result: more right answers wins; with the same number, the shorter total time wins. Both see the result with the right answers
   and the explanations after a mistake (as in the exercises).
5. Limits: at most 3 open challenges per pupil; at most 5 duels a day; the same two players at most twice a day.
6. Fairness / cheating: the questions come from the public exercise files, so a pupil could look an answer up. The timer per
   question (about 20 seconds) and the time in the result make that pointless; the server keeps the start and end time.

## 3. League

- Points from what players already do in the exercises (the Results are saved anyway), **only from the day they joined**:
  1 point per right answer in an activity finished to the end (quiz, match, gap, unit tests, puzzles); duels: **+5 for a win, +2 for
  playing**.
- Tables: **this week** and **this month**, for the **whole school** and, with a switch, **my grade**. Shown: place, nickname, grade,
  points. A player sees their own place even outside the top 20.
- A new week starts on Monday; the table of the last week stays visible until Wednesday.

## 4. For the teacher (Results page, new tab "Duels & league")

- Players: real name, class, nickname, joined, duels played; **change a nickname**, **remove a player**. Nicknames show at once,
  so the list marks the nicknames that are new since the teacher's last visit.
- Duels of the last weeks (who against whom, unit, result) and the league tables with real names.
- A **switch to pause** the whole competition (e.g. before tests or if something goes wrong); while paused, the card says so.

## 5. Storage (Results Sheet, hidden tabs)

- `Igralci` (players): e-mail, class, nickname, joined, left, changed by the teacher.
- `Dvoboji` (duels): id, created, challenger, opponent, book, set, kind, seed, deadline, status, both scores and times.
- League points are counted from the Results tab and the duels (nothing extra stored).
- No new data about pupils who did not join.

## 6. Data protection (draft for DATA-PROTECTION.md – to be confirmed by the school before pupils use it)

- SL: »od … **dvoboji in liga** pri angleških vajah (prostovoljno): sodelujejo samo učenci, ki se sami prijavijo. Drugi učenci jih
  vidijo le pod **vzdevkom**, ki si ga izberejo sami (učitelj ga lahko kadar koli spremeni ali odstrani), in z razredom (npr. 7. razred), nikoli z imenom ali e-naslovom. Shrani se:
  e-naslov, razred, vzdevek, datum prijave, dvoboji (kdo s kom, katera snov, rezultat, čas) – v isti zasebni preglednici kot rezultati
  vaj. Točke lige se izračunajo iz že shranjenih rezultatov vaj od dneva prijave. Učenec lahko kadar koli izstopi; njegov vzdevek
  takoj izgine s seznamov. Vse vidi samo učitelj angleščine; podatki se izbrišejo ob koncu šolskega leta.«
- EN: the same in English.
- Because pupils see each other (by nickname), the school should confirm this before it starts (like the gradebook text on 26 Nov).

## 7. Steps

1. Server: players (join, nickname, leave), teacher approval, pause switch; tests.
2. Duel: challenge, play (the exercise page's question engine), accept / decline, result, expiry; tests.
3. League: weekly and monthly tables from Results + duels; tests.
4. Exercise page card; Results tab for the teacher; DATA-PROTECTION; try it with test pupils (Roster category "test").

## Further decisions (9 Dec 2026)

1. Nicknames are **shown at once** (no approval first); the teacher can change or remove them.
2. A challenged pupil has **2 days**; a duel has **10 questions**, about 20 s each (vocabulary 15 s).
3. League points: **1 per right answer** in a finished activity, **+5 for a duel win, +2 for playing a duel**.

## Competitions of up to 5 players (decisions of the teacher, 9 Dec 2026, the same evening)

A duel is now a competition of 2; a pupil can also start a competition of up to 5.
- The creator **invites 1–4 players** by nickname; each invited player accepts (plays) or declines.
- Everybody plays the same 10 questions **when they want, within 2 days**; the creator plays first.
- Result: a **ranking** (more right answers first, then the shorter time; exactly the same score and time share a place). The match is
  final when everybody has played or declined, or when the 2 days are over and at least 2 have played (otherwise it expires).
- League points: +2 for every finished match played, **+5 / +3 / +1 for places 1 / 2 / 3, never for the last place** (a duel: +5 for the
  winner, nothing for a draw).
- Storage: hidden tabs `Tekme` (one row per match) and `Tekme_igralci` (one row per player of a match); the old tab `Dvoboji` was
  never used and can be deleted.
- Limits as before: 3 open matches started by a pupil, 5 matches a day, the same two players at most twice a day.

## Consent (decisions of the teacher, 9 Dec 2026)

Nobody is put into a match without agreeing.
- An invited pupil first sees **"✓ Accept / No, thanks"** – no playing yet. The match starts as soon as **at least one** invited player has
  accepted; then everyone who accepted plays (the creator too, in any order), within 2 days of the invitation.
- **Visibility:** other players see only the creator and those who accepted. The creator sees only counts ("2 invitations waiting · 1 said
  no"), never names of pupils who have not accepted or said no. A finished match a pupil said no to disappears from their list.
- **"Others may invite me"** switch in the 👤 tab (Igralci column G 'Brez povabil' = 'ne'): when off, the pupil is not in the list of
  opponents and cannot be invited; they can still invite others and collect league points.
- Statuses: invite (nobody has accepted yet) → open (playing) → done / expired; declined when all said no. Player states: invited →
  accepted → played, or declined.
- The teacher sees everything with real names, including who said no.

## More tables and teacher competitions (decisions of the teacher, 10 Dec 2026)

- **League tables:** 🏆 Points, 🥇 Wins (1st places with a bonus; a full tie is no win), 🎯 Accuracy (% right in duels and competitions,
  only players with at least 3 played in the period), 🔥 Activity (exercises finished + matches played). Each for this week, this month
  or the **school year** (from 1 September). Pupils see them by nickname (whole school / my grade).
- **Teacher, "📊 League and classes":** the same tables with real names, class and every number, plus a **by-class** overview (players,
  points, points per player, exercises, matches, wins).
- **Teacher, "➕ New competition":** the teacher picks joined pupils by name or a whole class (at most 30), the questions and how long it
  is open (1–7 days). The pupils still accept or say no ("✉️ Teacher invites you…"); pupils with invitations switched off are left out.
  The teacher does not play. It does not count for the pupils' own daily limits; league points as usual. Tekme column J 'Učitelj' = '1'.

## Limits changed (the teacher, 10 Dec 2026)

- **10 matches a day** per pupil (was 5); all of them give league points. **No limit for the same pair** (was twice a day). Still at most
  3 open matches started by one pupil. The teacher's competitions do not count for these limits.

## More kinds of questions (the teacher, 10 Dec 2026: "All four")

Built in duel/index.html from files the exercise page already has; the server only checks the kind (CMP_KINDS) and keeps a reading text.
- **📖 Reading** (units only, all 45): the unit's 2 texts (reading-<class>.js), 5 questions each – true / false / doesn't say and one question
  about the text with the other answers as wrong choices. The text is shown above every question (at most 1500 characters, line breaks
  kept). 60 s for the first question of each text, then 25 s.
- **🖼️ Pictures** (31 units, 7 Extra topics): "🎂" → the word, or the word → its picture; 12 s.
- **🗂️ Sort the words** (all units and Extra topics): the groups of the Expert mind map (deepunits-<class>.js, deepmaps.js): "Which word belongs
  to …?" / "Which word does NOT belong to …?". Wrong answers come only from ANOTHER main branch (so "squirrel" is never wrong for "Wild
  mammals"). 20 s.
- **✍️ Spelling** (all units, 70 of 81 Extra levels): "How do you spell 'raca' in English?" – the word and 3 wrong spellings made from it
  (swapped, doubled, dropped letters, ie/ei …). Asked by the Slovene meaning, so a wrong spelling that is another real word is still wrong. 15 s.
- For Extra topics, Pictures and Sort use the whole topic (no level). Where a unit has too few, the pupil gets a short message.

## The league in "My progress" (the teacher, 10 Dec 2026)

My progress (private, every pupil) and the League (optional, nicknames) stay separate. Only for pupils who joined, pupilhome also sends
`lg: {place, points, of}` (cmpHomeLine_, the week table cached 5 minutes): the closed "My progress" shows "· 🏆 1st in the league", the
open one a link "🏆 League this week: 1st of 12 · 36 points →" to the duel page. Pupils who did not join see nothing new.

## 20 a day, 90 s for reading (the teacher, 11 Dec 2026)

- **20 matches a day** per pupil (CMP_DAY_MAX; was 10), all with league points, still no limit for the same pair.
- **Reading:** 90 s for the first question of each text (was 60), then 25 s.

## Points by kind (the teacher, 11 Dec 2026)

Quick kinds earned more per minute than reading. Points for playing a finished match now depend on the kind (about the same per minute):
Vocabulary, Pictures, Spelling **+2**; Mixed, Sort the words **+3**; Reading **+6** (CMP_PLAY in Code.gs, PLAY in duel/index.html). The place
bonus +5 / +3 / +1 is the same for every kind. The league is computed live, so this counts for all matches, also those played before.

## Competitions of up to 10 (the teacher, 11 Dec 2026)

A pupil invites **up to 9 opponents** (10 players with the creator; CMP_MAX_OPP, was 4). The teacher's competitions stay at up to 30.
DATA-PROTECTION (EN, SL): "competitions of up to 10 players, up to 30 when the teacher sets them up" (the teacher chose to update the numbers).

## The place bonus by players beaten (the teacher, 11 Dec 2026)

A quick win still scored too much (+5 for every win). Now: **+1 for every player you beat** (a worse place), × the kind's factor – quick
kinds ×1, Mixed and Sort the words ×1.5, Reading ×3 (rounded; CMP_WIN / cmpBonus_). The last place and a full tie get nothing. Examples:
vocabulary duel won 2 + 1 = 3, reading duel won 6 + 3 = 9, a vocabulary competition of 10 won 2 + 9 = 11. No daily cap. Counts for all matches.

## Exercise points once a day per exercise (the teacher, 11 Dec 2026)

Repeating an easy exercise climbed the Points table (1 point per right answer, every time). Now the same exercise – the same tab (Results or
Puzzles), topic and activity – counts once a day, with the best result of that day. Different exercises still all count; every finished
exercise still counts for Activity. Applies to the whole league (computed live).
