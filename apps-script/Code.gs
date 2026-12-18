/**
 * English Classroom Hub - results collector + analysis tabs.
 * Paste into the Apps Script project attached to the PRIVATE Google Sheet
 * (Extensions > Apps Script). Full steps: SETUP.md.
 *
 * doPost:  receives {token, cls, unit, topic, activity, score, total}, checks the Google ID token
 *          and adds one row at the TOP of "Results" (newest first). E-mail and name come from the
 *          verified token, never from what the browser claims. School year, the pupil's real class
 *          (from the "Roster" tab), the book, the unit title and the difficulty level are added on the server.
 * Archive: previous school years can be moved to the hidden "Archive" tab (menu), so "Results" stays short.
 *          The analysis tabs always read Results + Archive together.
 * Menu:    "English hub" > set up analysis tabs / refresh classes / new school year / archive / delete.
 */

var CLIENT_ID = '723989491910-q0hi1qdpm23kag6fs11rir3o8gqkb0q5.apps.googleusercontent.com';
var ALLOWED_DOMAIN = 'os-verzej.si';   // only this Google Workspace domain may save; '' = anyone
var TZ = 'Europe/Ljubljana';

var SHEET = 'Results';
var ROSTER = 'Roster';
var ARCHIVE = 'Archive';
var HEADER = ['Time', 'Email', 'First name', 'Last name', 'Class', 'Topic', 'Activity', 'Score', 'Total', 'Percent',
              'School year', 'Class (roster)', 'Book', 'Unit', 'Level', 'Unit title', 'Level name', 'Hard', 'Result id'];
//             A       B        C            D            E        F        G           H        I        J
//             K              L                M       N       O        P            Q            R     S
// "Class" (E) is the coursebook id of the exercise link (6b, 7a...), "Class (roster)" (L) the pupil's real class.
// M-R are worked out on the server: book name, unit, difficulty (1 easy, 2 medium, 3 hard), "Book · Unit · Topic",
// the level as text, and 1 for a hard test. S is a random id sent by the pupil's page: if the same result arrives
// twice (a retry after a lost answer) it is saved only once. O-S are hidden helper columns.
var BASE_COLS = 10;
var NCOLS = HEADER.length;
var BOOK_IDS = ['All', '6b', '7a', '7bc', '8a', '8b', '9a', '9b', 'extra'];
var BOOKS = { '6b': 'Project 1', '7a': 'Dream Team Starter', '7bc': 'Project 2', '8a': 'Dream Team 1',
              '8b': 'Project 3', '9a': 'Dream Team 2', '9b': 'Project 4', 'extra': 'Extra practice' };
var LEVELS = { 1: '1 Easy', 2: '2 Medium', 3: '3 Hard' };
var LEVEL_LIST = ['All', '1 Easy', '2 Medium', '3 Hard'];
// Unit of each exercise topic (book id | topic title), so results saved without a unit still get one.
var UNITS = {
  "6b|Introduction": "Unit 1",
  "6b|Friends and Family": "Unit 2",
  "6b|My world": "Unit 3",
  "6b|Time": "Unit 4",
  "6b|Places": "Unit 5",
  "6b|People": "Unit 6",
  "7a|New start!": "Starter",
  "7a|You are a good player!": "Unit 1",
  "7a|Who's this?": "Unit 2",
  "7a|This is a great place!": "Unit 3",
  "7a|Charlie doesn't like shopping": "Unit 4",
  "7a|Give the ball to me!": "Unit 5",
  "7a|Let's have a party!": "Unit 6",
  "7bc|My life": "Unit 1",
  "7bc|Animals": "Unit 2",
  "7bc|Holidays": "Unit 3",
  "7bc|Food": "Unit 4",
  "7bc|The world": "Unit 5",
  "7bc|Entertainment": "Unit 6",
  "8a|Let's remember": "Revision",
  "8a|He's playing his guitar": "Unit 1",
  "8a|Is Paul buying the tickets?": "Unit 2",
  "8a|I'm having a party tomorrow!": "Unit 3",
  "8a|I'm going to be a millionaire": "Unit 4",
  "8a|I was terrible!": "Unit 5",
  "8a|Did you really love me?": "Unit 6",
  "8b|My life": "Unit 1",
  "8b|The future": "Unit 2",
  "8b|Times and places": "Unit 3",
  "8b|London": "Unit 4",
  "8b|Experiences": "Unit 5",
  "8b|Problems": "Unit 6",
  "9a|Let's remember": "Revision",
  "9a|Jeff's a DJ now!": "Unit 1",
  "9a|Ricky's question": "Unit 2",
  "9a|Tina tells Karen the truth": "Unit 3",
  "9a|The worst day of my life": "Unit 4",
  "9a|We'll need a name!": "Unit 5",
  "9a|The London Eye": "Unit 6",
  "9b|Past and Present": "Unit 1",
  "9b|Fame and Fortune": "Unit 2",
  "9b|Health and safety": "Unit 3",
  "9b|Heroes": "Unit 4",
  "9b|Our environment": "Unit 5",
  "9b|Relationships": "Unit 6"
};

// Change this text whenever the code of doPost changes: the health check compares it with what the published web app answers,
// so it can tell you that the saved code has not been deployed as a new version yet.
var CODE_VERSION = '2026-12-18.1';

// ---------------------------------------------------------------- saving results

function doPost(e) {
  try {
    var d = JSON.parse(e.postData.contents);
    if (d.action === 'roster') return rosterReply_(d);       // teacher-only, used by the Classroom Tools page
    if (d.action === 'stats') return statsReply_(d);         // teacher-only, used by the Results page
    if (d.action === 'qstats') return qstatsReply_(d);       // teacher-only: question-level statistics
    if (d.action === 'homework') return homeworkReply_(d);   // a pupil: own open homework
    if (d.action === 'mistakes') return mistakesReply_(d);   // a pupil: own wrong answers in one unit (for "Practise my mistakes")
    if (d.action === 'myprogress') return myProgressReply_(d); // a pupil: own numbers of this school year ("My progress")
    if (d.action === 'hwlist') return hwListReply_(d);       // teacher-only: assignments with every pupil's progress
    if (d.action === 'hwsave') return hwSaveReply_(d);       // teacher-only: new assignment
    if (d.action === 'hwdelete') return hwDeleteReply_(d);   // teacher-only: remove an assignment
    if (d.action === 'board') return boardReply_(d);         // teacher-only: the exercise keys for the board pages
    if (d.action === 'boardsave') return boardSaveReply_(d); // teacher-only: one edited section of the board text
    if (d.action === 'boardmarks') return boardMarksReply_(d);       // teacher-only: pinned exercises and "where the class stopped"
    if (d.action === 'boardmarkset') return boardMarkSetReply_(d);   // teacher-only: pin / unpin an exercise, set / clear a class stop
    if (d.action === 'goalset') return goalSetReply_(d);             // a pupil: sets the weekly goal (only while SRL_ON = 1)
    if (d.action === 'candoget') return canDoGetReply_(d);           // a pupil: own "I can" ratings of one unit (only while SRL_ON = 1)
    if (d.action === 'candoset') return canDoSetReply_(d);           // a pupil: saves the ratings of one unit
    if (d.action === 'candostats') return canDoStatsReply_(d);       // teacher-only: all ratings with names (pupil detail in Results)
    if (d.action === 'srlstats') return srlStatsReply_(d);           // teacher-only: anonymous self-regulation indicators per class and week
    if (d.action === 'reflectset') return reflectSetReply_(d);       // a pupil: the "Next I will..." choice after a test (only while SRL_ON = 1)
    if (d.action === 'goalmistakes') return goalMistakesReply_(d);   // a pupil: the units where they have open mistakes (for the goal picker)
    if (d.action === 'pupilhome') return pupilHomeReply_(d);         // a pupil: homework + "My progress" in ONE request (faster than two)
    if (d.action === 'puzzlestats') return puzzleStatsReply_(d);       // teacher-only: results of the online puzzles (separate tab "Puzzles")
    if (d.action === 'rshome') return rsHomeReply_(d);                 // development team section: any account on the access list
    if (d.action === 'rsguide') return rsGuideReply_(d);               // the guide text (accounts on the access list)
    if (d.action === 'rsaccess') return rsAccessReply_(d);             // teacher-only: the access list, settings, change log
    if (d.action === 'rsaccessset') return rsAccessSetReply_(d);       // teacher-only: saves the access list and settings
    if (d.action === 'rspick') return rsPickReply_(d);                 // strategy picker team/izbira/: the cards + the picker fields (accounts on the list)
    if (d.action === 'rspickseed') return rsPickSeedReply_(d);         // teacher-only: first filling of the picker fields (only while the tab is empty)
    if (d.action === 'rspickreview') return rsPickReviewReply_(d);     // team review of the picker fields team/izbira/pregled/ (role skupina)
    if (d.action === 'rspicknote') return rsPickNoteReply_(d);         // add an opinion to one strategy
    if (d.action === 'rspicknotedel') return rsPickNoteDelReply_(d);   // delete an own opinion
    if (d.action === 'rspickedit') return rsPickEditReply_(d);         // admin: change one row of RS_Izbira and mark it reviewed
    if (d.action === 'rsobs') return rsObsReply_(d);                   // observation sheet team/opazovanje/: lists + own observations (accounts on the list)
    if (d.action === 'rsobssave') return rsObsSaveReply_(d);           // save a new or an own observation
    if (d.action === 'rsobsdelete') return rsObsDeleteReply_(d);       // delete an own observation
    if (d.action === 'rsplan') return rsPlanReply_(d);                 // one saved lesson plan for team/izbira/?plan= (author or role skupina)
    if (d.action === 'rsplansave') return rsPlanSaveReply_(d);         // save a new or an own lesson plan from team/izbira/
    if (d.action === 'rsplandelete') return rsPlanDeleteReply_(d);     // delete an own lesson plan (observations keep their data, lose the link)
    if (d.action === 'rsobsnote') return rsObsNoteReply_(d);           // team feedback on the observation sheet itself (role skupina; delete with rspicknotedel)
    if (d.action === 'rsresults') return rsResultsReply_(d);           // questionnaire results team/rezultati/ (skupina; other roles per rezultati_odprti): coded answers, names only for the team / own class
    if (d.action === 'rsmeet') return rsMeetReply_(d);                 // meetings of the self-evaluation group team/sestanki/ (role szs): list + members
    if (d.action === 'rsmeetsave') return rsMeetSaveReply_(d);         // add or edit one meeting (any SZS member)
    if (d.action === 'rsmeetdelete') return rsMeetDeleteReply_(d);     // delete one meeting (any SZS member)
    if (d.action === 'gbinit') return gbInitReply_(d);                 // teacher-only gradebook results/gradebook/: classes and pupils of every school year, periods
    if (d.action === 'gbyear') return gbClassReply_(d, true);         // teacher-only: the same for EVERY class of one school year (overview with filters)
    if (d.action === 'gbclass') return gbClassReply_(d);               // teacher-only: tests with points and oral grades of one class and school year
    if (d.action === 'gbtestsave') return gbTestSaveReply_(d);         // teacher-only: new or changed test (parts, points, grade limits)
    if (d.action === 'gbtestdelete') return gbTestDeleteReply_(d);     // teacher-only: delete a test with its points
    if (d.action === 'gbpointssave') return gbPointsSaveReply_(d);     // teacher-only: the points of one test (every pupil and attempt)
    if (d.action === 'gboralsave') return gbOralSaveReply_(d);         // teacher-only: one oral grade
    if (d.action === 'gboraldelete') return gbOralDeleteReply_(d);     // teacher-only: delete one oral grade
    if (d.action === 'gboralbulk') return gbOralBulkReply_(d);         // teacher-only: oral grades of several pupils at once (one topic and date)
    if (d.action === 'gbpupil') return gbPupilReply_(d);
    if (d.action === 'gbea') return gbEaReply_(d);
    if (d.action === 'rsusage') return rsUsageReply_(d);
    if (d.action === 'cmpme') return cmpMeReply_(d);                   // duels and league (docs/COMPETITION-PLAN.md): the pupil's own state
    if (d.action === 'cmpjoin') return cmpJoinReply_(d);               // join with a nickname (or change it)
    if (d.action === 'cmpleave') return cmpLeaveReply_(d);             // leave
    if (d.action === 'cmpchallenge') return cmpChallengeReply_(d);     // new duel with its 10 questions
    if (d.action === 'cmpstart') return cmpStartReply_(d);             // the questions of a duel, without the answers
    if (d.action === 'cmpanswer') return cmpAnswerReply_(d);           // the answers of one player; graded here
    if (d.action === 'cmpaccept') return cmpAcceptReply_(d);           // an invited pupil agrees to take part
    if (d.action === 'cmpdecline') return cmpDeclineReply_(d);         // an invited pupil says no
    if (d.action === 'cmpprefs') return cmpPrefsReply_(d);             // "Others may invite me" on/off
    if (d.action === 'cmpleague') return cmpLeagueReply_(d);           // league table (week / month, school / grade)
    if (d.action === 'cmpadmin') return cmpAdminReply_(d);             // teacher: players with names, duels, pause
    if (d.action === 'cmpadminset') return cmpAdminSetReply_(d);
    if (d.action === 'cmpteachnew') return cmpTeachNewReply_(d);       // teacher: a competition for chosen pupils (they still accept)       // teacher: pause on/off, change a nickname, remove a player               // teacher-only (admin): how often each colleague opened each part of the site                     // teacher-only: tick / untick "already in eAsistent" for chosen grades               // teacher-only: one pupil's grades in every school year
    if (d.action === 'ping') return out_({ ok: true, v: CODE_VERSION });   // no data; used by "Check that everything works" in the Sheet menu
    var who = verify_(d.token);
    if (!who) return out_({ ok: false, error: 'token' });

    var score = Number(d.score), total = Number(d.total);
    if (!isFinite(score) || !isFinite(total) || total <= 0 || total > 100 || score < 0 || score > total) {
      return out_({ ok: false, error: 'data' });
    }

    var lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
      var isPuzzle = PUZZLE_ACTS.indexOf(text_(d.activity)) >= 0;       // puzzles go to their own tab
      var sh = isPuzzle ? puzzleSheet_() : resultsSheet_();
      var id = text_(d.id);
      if (id && sh.getLastRow() > 1) {                      // the same result sent again (retry): already saved
        var recent = sh.getRange(2, NCOLS, Math.min(80, sh.getLastRow() - 1), 1).getValues();
        for (var i = 0; i < recent.length; i++) if (recent[i][0] === id) return out_({ ok: true });
      }
      var now = new Date(), year = schoolYear_(now);
      var cls = text_(d.cls), topic = text_(d.topic), activity = text_(d.activity);
      var row = [now, who.email, text_(who.first), text_(who.last), cls, topic,
                 activity, score, total, Math.round(100 * score / total) / 100,
                 year, classFor_(rosterRows_(), who.email, who.first, who.last, year)]
                .concat(derived_(cls, text_(d.unit), topic, activity), [id]);
      sh.insertRowAfter(1);                                 // newest result on top
      sh.getRange(2, 1, 1, NCOLS).setFontWeight('normal').setBackground(null).setValues([row]);
      if (id && d.qs instanceof Array) {                    // question details must never stop the result from being saved
        try { saveQuestions_(now, id, cls, row[15], activity, year, row[11], d.qs); } catch (e2) {}
      }
      if (id && d.srl && srlOn_() && !isPuzzle && REFLECT_ACTS.indexOf(activity) >= 0) {      // the pupil's prediction before a test (only while the prompts are on)
        try {
          var conf = Math.round(Number(d.srl.c)), aim = Math.round(Number(d.srl.t));
          if (conf >= 1 && conf <= 4 && [65, 80, 90].indexOf(aim) >= 0) { var rsh = reflectionsSheet_(), rrow = [now, year, id, 'confidence', conf, aim]; rsh.appendRow(rrow); rsh.getRange(rsh.getLastRow(), 1, 1, RHEADER.length).setValues([rrow]); }
        } catch (e4) {}
      }
    } finally { lock.releaseLock(); }
    return out_({ ok: true });
  } catch (err) {
    return out_({ ok: false, error: 'server' });
  }
}

// Class lists for the Classroom Tools page: names only (never e-mails), newest school year in the Roster,
// and only for the teacher. Teacher e-mails are kept in Project Settings > Script properties (TEACHER_EMAILS),
// so they are not in this public file.
function rosterReply_(d) {
  var who = verify_(d.token);
  if (!who || !isTeacher_(who.email)) return out_({ ok: false, error: 'token' });

  var sh = SpreadsheetApp.getActive().getSheetByName(ROSTER);
  if (!sh || sh.getLastRow() < 2) return out_({ ok: true, year: '', classes: {} });
  var rows = sh.getRange(2, 1, sh.getLastRow() - 1, Math.max(6, Math.min(8, sh.getLastColumn()))).getValues().filter(function (r) { return catOf_(r[7]) !== 'test'; }), year = '';
  rows.forEach(function (r) { var y = String(r[1]).trim(); if (/^\d{4}-\d{2}$/.test(y) && y > year) year = y; });
  var byClass = {};
  rows.forEach(function (r) {
    // column F (optional) = the name as "Firstname Surname", for names that cannot be split automatically
    var y = String(r[1]).trim(), cls = String(r[2]).trim(), name = String(r[3]).trim(), shown = String(r[5]).trim();
    if (y !== year || !cls || !name) return;
    (byClass[cls] = byClass[cls] || []).push([name, shown]);
  });
  var classes = {};
  Object.keys(byClass).sort().forEach(function (c) { classes[c] = byClass[c].sort(function (a, b) { return a[0].localeCompare(b[0], 'sl'); }); });
  return out_({ ok: true, year: year, classes: classes });
}

// ---------------------------------------------------------------- question-level data
// One row per answered question (no names: the Result id links it to the row in Results).
var QSHEET = 'Questions';
var QHEADER = ['Time', 'Result id', 'Book', 'Unit title', 'Activity', 'Question', 'Right answer', 'Chosen / typed', 'Right', 'School year', 'Class (roster)'];

function clip_(v, n) {
  var s = String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function questionsSheet_() {
  var ss = SpreadsheetApp.getActive(), sh = ss.getSheetByName(QSHEET);
  if (!sh) {
    sh = ss.insertSheet(QSHEET);
    sh.appendRow(QHEADER); sh.setFrozenRows(1); sh.getRange(1, 1, 1, QHEADER.length).setFontWeight('bold');
    sh.getRange('A:A').setNumberFormat('dd.mm.yyyy hh:mm'); sh.getRange('J:K').setNumberFormat('@');
    if (ss.getActiveSheet().getName() === QSHEET) ss.setActiveSheet(ss.getSheetByName(SHEET));
    sh.hideSheet();
  }
  return sh;
}

// qs = [[question, right answer, chosen, 1/0], ...] (at most 40)
function saveQuestions_(time, id, book, unitTitle, activity, year, rosterClass, qs) {
  var rows = [];
  qs.slice(0, 40).forEach(function (q) {
    if (!(q instanceof Array) || q.length < 4) return;
    var typed = /^(Fill the gap|Match)$/.test(String(activity));          // typed words / pairs: 40 characters, multiple choice: 90
    rows.push([time, id, clip_(book, 20), clip_(unitTitle, 120), clip_(activity, 30), clip_(q[0], 110), clip_(q[1], 90), clip_(q[2], typed ? 40 : 90),
               Number(q[3]) ? 1 : 0, year, rosterClass]);
  });
  if (!rows.length) return;
  var sh = questionsSheet_(), start = sh.getLastRow() + 1, need = start + rows.length - 1;
  if (need > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), need - sh.getMaxRows() + 1000);
  sh.getRange(start, 1, rows.length, QHEADER.length).setValues(rows);
}

// Aggregated per school year, class, book, unit, activity and question.
// [year, class, book id, unit title, activity, question, right answer, answers, wrong answers, most common wrong answers]
function questionStats_() {
  var sh = SpreadsheetApp.getActive().getSheetByName(QSHEET);
  if (!sh || sh.getLastRow() < 2) return [];
  var agg = {}, order = [];
  sh.getRange(2, 1, sh.getLastRow() - 1, QHEADER.length).getValues().forEach(function (r) {
    if (!r[1]) return;
    var k = [r[9], r[10], r[2], r[3], r[4], r[5], r[6]].join('\u0001'), o = agg[k];
    if (!o) { o = agg[k] = { a: [r[9], r[10], r[2], r[3], r[4], r[5], r[6]], n: 0, wrong: 0, w: {} }; order.push(k); }
    o.n++;
    if (!Number(r[8])) { o.wrong++; var c = String(r[7]).trim() || '(empty)'; o.w[c] = (o.w[c] || 0) + 1; }
  });
  return order.map(function (k) {
    var o = agg[k], top = Object.keys(o.w).sort(function (x, y) { return o.w[y] - o.w[x]; }).slice(0, 3)
      .map(function (c) { return c + ' (' + o.w[c] + ')'; }).join(' | ');
    return o.a.concat([o.n, o.wrong, top]);
  });
}

function qstatsReply_(d) {
  var who = verify_(d.token);
  if (!who || !isTeacher_(who.email)) return out_({ ok: false, error: 'token' });
  return out_({ ok: true, rows: questionStats_() });
}
function isTeacher_(email) {
  var allowed = String(PropertiesService.getScriptProperties().getProperty('TEACHER_EMAILS') || '')
    .toLowerCase().split(/[\s,;]+/).filter(String);
  return allowed.indexOf(String(email).toLowerCase()) >= 0;
}

// A signed-in pupil asks for THEIR OWN progress in the current school year (found by the e-mail of the Google sign-in; nobody
// else's data is returned). total, avg (0-1), week = activities in the last 7 days, streak = days in a row with an activity
// (counting back from today, or from yesterday if nothing was done yet today), units = [{book, topic, title, n, avg, best, last}],
// recent = [[time, unit title, activity, percent 0-1]] newest first.
function myProgressReply_(d) {
  var who = verify_(d.token);
  if (!who) return out_({ ok: false, error: 'token' });
  var email = String(who.email).toLowerCase(), year = schoolYear_(new Date()), sh = SpreadsheetApp.getActive().getSheetByName(SHEET), mine = [];
  if (sh && sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, NCOLS).getValues().forEach(function (r) {
    if (r[0] instanceof Date && String(r[1]).toLowerCase() === email && String(r[10]) === year && r[8] > 0) mine.push(r);
  });
  // puzzles (own tab, not part of the numbers below): how many this school year, and how many in the last 7 days
  var puzzles = 0, puzzlesWeek = 0, ps = SpreadsheetApp.getActive().getSheetByName(PSHEET);
  if (ps && ps.getLastRow() > 1) ps.getRange(2, 1, ps.getLastRow() - 1, 11).getValues().forEach(function (r) {
    if (r[0] instanceof Date && String(r[1]).toLowerCase() === email && String(r[10]) === year) { puzzles++; if (r[0].getTime() >= Date.now() - 7 * 86400000) puzzlesWeek++; }
  });
  var DAY = 86400000, now = Date.now(), days = {}, sum = 0, week = 0, units = {}, order = [];
  var key = function (t) { return Utilities.formatDate(new Date(t), TZ, 'yyyy-MM-dd'); };
  var prevDay = function (k) { return Utilities.formatDate(new Date(new Date(k + 'T12:00:00Z').getTime() - DAY), 'UTC', 'yyyy-MM-dd'); };
  mine.forEach(function (r) {
    var t = r[0].getTime(), p = r[7] / r[8];
    days[key(t)] = 1; sum += p; if (t >= now - 7 * DAY) week++;
    var k = r[4] + '\u0001' + r[5], o = units[k];
    if (!o) { o = units[k] = { book: String(r[4]), topic: String(r[5]), title: String(r[15] || r[5]), n: 0, sum: 0, best: 0, last: 0 }; order.push(k); }
    o.n++; o.sum += p; if (p > o.best) o.best = p; if (t > o.last) o.last = t;
  });
  var today = key(now), k2 = days[today] ? today : prevDay(today), streak = 0;
  while (days[k2]) { streak++; k2 = prevDay(k2); }
  // extras: questions answered, active days, longest streak, weekly averages of the last 8 weeks (oldest first), last 30 days vs the 30 before
  var qTotal = 0, qRight = 0, perfect = 0, w8 = [], i, s30 = 0, n30 = 0, sP = 0, nP = 0;
  for (i = 0; i < 8; i++) w8.push({ n: 0, sum: 0 });
  mine.forEach(function (r) {
    var t = r[0].getTime(), p = r[7] / r[8], age = now - t;
    qTotal += r[8]; qRight += r[7]; if (p >= 1) perfect++;
    var wi = Math.floor(age / (7 * DAY)); if (wi >= 0 && wi < 8) { w8[7 - wi].n++; w8[7 - wi].sum += p; }
    if (age < 30 * DAY) { s30 += p; n30++; } else if (age < 60 * DAY) { sP += p; nP++; }
  });
  var dayKeys = Object.keys(days).sort(), longest = 0, run = 0, prevK = '';
  dayKeys.forEach(function (k) { run = (prevK && prevDay(k) === prevK) ? run + 1 : 1; prevK = k; if (run > longest) longest = run; });
  mine.sort(function (a, b) { return b[0].getTime() - a[0].getTime(); });
  return out_({ ok: true, year: year, total: mine.length, avg: mine.length ? sum / mine.length : 0, week: week, streak: streak,
    puzzles: puzzles, puzzlesWeek: puzzlesWeek,
    questions: qTotal, right: qRight, perfect: perfect, activeDays: dayKeys.length, longest: longest,
    weeks: w8.map(function (o) { return o.n ? { n: o.n, avg: o.sum / o.n } : { n: 0, avg: 0 }; }),
    last30: n30 ? { n: n30, avg: s30 / n30 } : null, prev30: nP ? { n: nP, avg: sP / nP } : null,
    units: order.slice(0, 80).map(function (k) { var o = units[k]; return { book: o.book, topic: o.topic, title: o.title, n: o.n, avg: o.sum / o.n, best: o.best, last: o.last }; }),
    recent: mine.slice(0, 6).map(function (r) { return [r[0].getTime(), String(r[15] || r[5]), String(r[6]), r[7] / r[8]]; }) });
}

// A signed-in pupil asks for THEIR OWN mistakes in one unit (book = the class id of the exercise link, topic = the unit title
// the page saves, e.g. "Experiences" or "Food and drink · Hard"). The Questions rows hold no names, so the pupil's rows are found
// through their result ids in Results. A question counts as a mistake while its latest answer (in any activity, also in
// "Mistakes practice") was wrong. Returns [{act, q, ans, n}] = original activity, question, right answer, number of wrong
// answers; most wrong first, at most 30. Nobody else's data is returned.
var MISTAKES_ACT = 'Mistakes practice';
function mistakesReply_(d) {
  var who = verify_(d.token);
  if (!who) return out_({ ok: false, error: 'token' });
  var book = clip_(d.book, 20), topic = clip_(d.topic, 120), email = String(who.email).toLowerCase();
  var ss = SpreadsheetApp.getActive(), rs = ss.getSheetByName(SHEET), qs = ss.getSheetByName(QSHEET);
  if (!book || !topic || !rs || !qs || rs.getLastRow() < 2 || qs.getLastRow() < 2) return out_({ ok: true, items: [] });
  var n = rs.getLastRow() - 1, mails = rs.getRange(2, 2, n, 1).getValues(), rids = rs.getRange(2, NCOLS, n, 1).getValues(), ids = {};
  for (var i = 0; i < n; i++) if (rids[i][0] && String(mails[i][0]).toLowerCase() === email) ids[String(rids[i][0])] = 1;
  var agg = {}, order = [], tail = ' · ' + topic;
  qs.getRange(2, 1, qs.getLastRow() - 1, QHEADER.length).getValues().forEach(function (r) {
    if (!ids[String(r[1])] || String(r[2]) !== book) return;
    var ut = String(r[3]);
    if (ut !== topic && ut.slice(-tail.length) !== tail) return;
    var k = r[5] + '\u0001' + r[6], t = r[0] instanceof Date ? r[0].getTime() : 0, o = agg[k];
    if (!o) { o = agg[k] = { act: '', q: String(r[5]), ans: String(r[6]), n: 0, t: 0, ok: 1 }; order.push(k); }
    if (String(r[4]) !== MISTAKES_ACT && !o.act) o.act = String(r[4]);
    if (!Number(r[8])) o.n++;
    if (t >= o.t) { o.t = t; o.ok = Number(r[8]) ? 1 : 0; }
  });
  var items = order.map(function (k) { return agg[k]; }).filter(function (o) { return !o.ok && o.act; })
    .sort(function (a, b) { return (b.n - a.n) || (b.t - a.t); }).slice(0, 30)
    .map(function (o) { return { act: o.act, q: o.q, ans: o.ans, n: o.n }; });
  return out_({ ok: true, items: items });
}

// ---------------------------------------------------------------- homework
// Tab "Homework": one row per assignment. Class = Roster class (teaching group); Pupils blank = the whole class,
// otherwise the chosen Roster names separated by ";". An activity counts as done when the pupil saved a result for
// that book + topic + activity after the assignment was created (best attempt; at least Min % when set).
// "Earlier work counts" = 1: a result from earlier in the same school year counts too, so every pupil only has to do what is still missing.
// Extra practice homework: Book = extra, Set = '<topic id>.<level>' (food.hard), Topic = 'Food and drink · Hard' (= what the page saves).
var HWSHEET = 'Homework';
// 'Kind' (column P, 25 Nov 2026): '' or 'home' = homework (due date); 'school' = schoolwork in the ICT room: Due = the lesson day, pupils see it
// only on that day, and it is kept out of the homework statistics
var HWHEADER = ['Id', 'Created', 'Class', 'Book', 'Set', 'Topic', 'Unit', 'Activities', 'Min %', 'Due', 'Note', 'Pupils', 'School year', 'Deleted', 'Earlier work counts', 'Kind'];
var HW_ACTS = { match: 'Match', quiz: 'Quiz', gap: 'Fill the gap', test: 'Unit test', test2: 'Unit test 2', gcheck: 'Grammar quick check',
  wordsearch: 'Word search', hangman: 'Hangman', scramble: 'Word scramble', crossword: 'Crossword', tarsia: 'Tarsia' };   // the last five are puzzles: their results are in the "Puzzles" tab

function hwSheet_() {
  var ss = SpreadsheetApp.getActive(), sh = ss.getSheetByName(HWSHEET);
  if (!sh) {
    sh = ss.insertSheet(HWSHEET);
    sh.appendRow(HWHEADER); sh.setFrozenRows(1); sh.getRange(1, 1, 1, HWHEADER.length).setFontWeight('bold');
    sh.getRange('B:B').setNumberFormat('dd.mm.yyyy hh:mm');
    sh.getRange('A:A').setNumberFormat('@'); sh.getRange('C:G').setNumberFormat('@'); sh.getRange('H:H').setNumberFormat('@');
    sh.getRange('J:M').setNumberFormat('@');
    var first = ss.getSheets().filter(function (s) { return s.getName() !== HWSHEET; })[0];
    if (first) ss.setActiveSheet(first);
    sh.hideSheet();
  }
  [15, 16].forEach(function (c) { if (!String(sh.getRange(1, c).getValue()).trim()) sh.getRange(1, c).setValue(HWHEADER[c - 1]).setFontWeight('bold'); });   // column O (11 Nov 2026), P (25 Nov 2026)
  return sh;
}

function hwDay_(v) { return v instanceof Date ? Utilities.formatDate(v, TZ, 'yyyy-MM-dd') : String(v || '').trim(); }

// all assignments that are not deleted: created = ms, due = 'yyyy-MM-dd', dueEnd = ms (end of that day)
function hwAll_() {
  var sh = hwSheet_();
  if (sh.getLastRow() < 2) return [];
  var out = [];
  sh.getRange(2, 1, sh.getLastRow() - 1, HWHEADER.length).getValues().forEach(function (r) {
    if (!r[0] || Number(r[13]) === 1 || !(r[1] instanceof Date)) return;
    var due = hwDay_(r[9]), acts = String(r[7]).split(',').filter(function (a) { return HW_ACTS[a]; });
    if (!acts.length) return;
    var names = String(r[11]).split(';').map(function (s) { return s.trim(); }).filter(String);
    out.push({ id: String(r[0]), created: r[1].getTime(), cls: String(r[2]), book: String(r[3]), set: String(r[4]), topic: String(r[5]),
      unit: String(r[6]), acts: acts, min: Number(r[8]) || 0, due: due,
      dueEnd: /^\d{4}-\d{2}-\d{2}$/.test(due) ? new Date(due + 'T23:59:59' + Utilities.formatDate(new Date(due + 'T12:00:00Z'), TZ, 'XXX')).getTime() : 0,
      note: String(r[10]), names: names, keys: names.map(nameKey_), year: String(r[12]), earlier: Number(r[14]) === 1,
      yearStart: /^\d{4}-\d{2}$/.test(String(r[12])) ? new Date(Number(String(r[12]).slice(0, 4)), 8, 1).getTime() : 0,
      kind: String(r[15]).trim() === 'school' ? 'school' : 'home' });
  });
  return out;
}

// finished results (Results tab only: homework is about the current school year): [time ms, email, first, last, book, topic, activity, score, total]
function hwResults_() {
  var out = [];
  [SHEET, PSHEET].forEach(function (n) {                       // the puzzles are saved in their own tab, but they can be homework too
    var sh = SpreadsheetApp.getActive().getSheetByName(n);
    if (!sh || sh.getLastRow() < 2) return;
    sh.getRange(2, 1, sh.getLastRow() - 1, 9).getValues().forEach(function (r) {
      if (r[0] instanceof Date && r[8] > 0) out.push({ t: r[0].getTime(), email: String(r[1]).toLowerCase(), nk: null, first: r[2], last: r[3],
        book: String(r[4]), topic: String(r[5]), act: String(r[6]), p: r[7] / r[8] });
    });
  });
  return out;
}

// progress of ONE person on one assignment: per activity best percent (null = not tried) and when it was first done properly
function hwProgress_(a, results, email, keys) {
  var names = a.acts.map(function (id) { return HW_ACTS[id]; });
  var per = names.map(function () { return { pct: null, at: null }; });
  email = String(email || '').toLowerCase();
  results.forEach(function (r) {
    if (r.book !== a.book || r.topic !== a.topic || r.t < (a.earlier ? a.yearStart : a.created)) return;    // "earlier work counts": anything from this school year
    var i = names.indexOf(r.act); if (i < 0) return;
    var mine = email && r.email === email;
    if (!mine) { if (r.nk === null) r.nk = nameKey_(r.first + ' ' + r.last); mine = keys.indexOf(r.nk) >= 0; }
    if (!mine) return;
    var o = per[i];
    if (o.pct === null || r.p > o.pct) o.pct = r.p;
    if (r.p * 100 >= a.min - 1e-9 && (o.at === null || r.t < o.at)) o.at = r.t;
  });
  var done = per.every(function (o) { return o.at !== null; });
  var doneAt = done ? Math.max.apply(null, per.map(function (o) { return o.at; })) : null;
  return { per: per, done: done, doneAt: doneAt, late: done && a.dueEnd > 0 && doneAt > a.dueEnd };
}

// One request for the exercise page: the pupil's homework and "My progress" ({ok, hw: {...homework reply}, prog: {...myprogress reply}}).
function pupilHomeReply_(d) {
  var who = verify_(d.token);
  if (!who) return out_({ ok: false, error: 'token' });
  if (rsIsStaff_(who.email)) rsVisit_(who.email, 'ex');          // English exercises: only staff accounts are counted, never pupils
  var hw = null, prog = null;
  try { hw = JSON.parse(homeworkReply_(d).getContent()); } catch (e) { hw = { ok: false }; }
  try { prog = JSON.parse(myProgressReply_(d).getContent()); } catch (e2) { prog = { ok: false }; }
  var srl = { on: false };                                            // self-regulation prompts: only while the teacher has switched them on (srlSwitch)
  try { if (srlOn_()) srl = srlState_(who); } catch (e3) { srl = { on: false }; }
  var cmp = false; try { cmp = cmpOn_(); } catch (e4) {}             // duels and league switched on: the exercise page shows its card
  var lg = null; try { if (cmp) lg = cmpHomeLine_(String(who.email).toLowerCase()); } catch (e5) {}   // "🏆 League this week" in My progress, only for players
  return out_({ ok: true, hw: hw, prog: prog, srl: srl, cmp: cmp, lg: lg });
}

// A pupil asks for their own homework (any signed-in school account; returns nothing for accounts without a class).
function homeworkReply_(d) {
  var who = verify_(d.token);
  if (!who) return out_({ ok: false, error: 'token' });
  var year = schoolYear_(new Date()), roster = rosterRows_(), cls = classFor_(roster, who.email, who.first, who.last, year);
  if (!cls) return out_({ ok: true, items: [] });
  var gk = nameKey_(who.first + ' ' + who.last), keys = [gk], email = String(who.email).toLowerCase();
  roster.forEach(function (r) {                       // the Roster name of this pupil (it may differ from the Google name)
    if ((r.year === year || !r.year) && ((r.email && r.email === email) || (r.name && r.name === gk)) && r.name) keys.push(r.name);
  });
  var today = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd'), G = groupsOf_(year, false);
  var list = hwAll_().filter(function (a) {
    return inCls_(a.cls, cls, G) && a.year === year && (!a.keys.length || a.keys.some(function (k) { return keys.indexOf(k) >= 0; })) &&
      (a.kind !== 'school' || a.due === today);                       // schoolwork: only on the lesson day
  });
  if (!list.length) return out_({ ok: true, items: [] });
  var results = hwResults_(), now = Date.now(), items = [];
  list.forEach(function (a) {
    var p = hwProgress_(a, results, who.email, keys);
    if (p.done && now - p.doneAt > 14 * 86400000) return;            // finished long ago: stop showing it
    items.push({ id: a.id, book: a.book, set: a.set, topic: a.topic, unit: a.unit, due: a.due, min: a.min, note: a.note, created: a.created, kind: a.kind,
      done: p.done, late: a.kind === 'school' ? false : p.late,
      acts: a.acts.map(function (id, i) { return { id: id, name: HW_ACTS[id], pct: p.per[i].pct, ok: p.per[i].at !== null }; }) });
  });
  items.sort(function (x, y) { return (x.done - y.done) || (x.due < y.due ? -1 : x.due > y.due ? 1 : 0); });
  return out_({ ok: true, items: items });
}

// Teacher: every assignment of the school year with all pupils of the class (or the chosen ones).
// assignment: {id, created, cls, book, set, topic, unit, acts:[ids], min, due, note, all: true if the whole class, pupils:[[name, [pct|null ...], doneAt|null, late]]}
function hwListReply_(d) {
  var who = verify_(d.token);
  if (!who || !isTeacher_(who.email)) return out_({ ok: false, error: 'token' });
  var year = schoolYear_(new Date()), rs = SpreadsheetApp.getActive().getSheetByName(ROSTER), people = [];
  if (rs && rs.getLastRow() > 1) {
    rs.getRange(2, 1, rs.getLastRow() - 1, Math.max(4, Math.min(8, rs.getLastColumn()))).getValues().forEach(function (r) {
      var y = String(r[1]).trim(), cls = String(r[2]).trim(), name = String(r[3]).trim(), email = String(r[0]).trim().toLowerCase();
      if (catOf_(r[7]) === 'test') return;
      if ((y === year || !y) && cls && (name || email)) people.push({ cls: cls, name: name || email, email: email, key: nameKey_(name) });
    });
  }
  var results = hwResults_(), items = [], G = groupsOf_(year, true);
  hwAll_().filter(function (a) { return a.year === year; }).sort(function (x, y) { return y.created - x.created; }).forEach(function (a) {
    var pupils = people.filter(function (p) { return inCls_(a.cls, p.cls, G) && (!a.keys.length || a.keys.indexOf(p.key) >= 0); }).map(function (p) {
      var pr = hwProgress_(a, results, p.email, p.key ? [p.key] : []);
      return [p.name, pr.per.map(function (o) { return o.pct; }), pr.doneAt, pr.late ? 1 : 0, pr.per.map(function (o) { return o.at !== null ? 1 : 0; })];
    });
    items.push({ id: a.id, created: a.created, cls: a.cls, book: a.book, set: a.set, topic: a.topic, unit: a.unit, acts: a.acts, min: a.min,
      due: a.due, dueEnd: a.dueEnd, note: a.note, all: !a.keys.length, earlier: a.earlier, kind: a.kind, pupils: pupils });
  });
  return out_({ ok: true, year: year, items: items, groups: G });
}

function hwSaveReply_(d) {
  var who = verify_(d.token);
  if (!who || !isTeacher_(who.email)) return out_({ ok: false, error: 'token' });
  var a = d.hw || {};
  var acts = (a.acts instanceof Array ? a.acts : []).filter(function (x) { return HW_ACTS[x]; });
  var due = String(a.due || ''), min = Math.round(Number(a.min) || 0), kind = a.kind === 'school' ? 'school' : '';   // schoolwork: due = the lesson day
  if (!clip_(a.cls, 40) || !clip_(a.book, 20) || !clip_(a.set, 60) || !clip_(a.topic, 80) || !acts.length || !/^\d{4}-\d{2}-\d{2}$/.test(due) || min < 0 || min > 100) {
    return out_({ ok: false, error: 'data' });
  }
  var names = (a.pupils instanceof Array ? a.pupils : []).slice(0, 60).map(function (n) { return clip_(n, 60).replace(/;/g, ' '); }).filter(String);
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var sh = hwSheet_(), now = new Date();
    // the same assignment saved twice within 10 minutes (e.g. the button was pressed again because the page was slow) is saved only once
    if (sh.getLastRow() > 1) {
      var recent = sh.getRange(Math.max(2, sh.getLastRow() - 14), 1, Math.min(15, sh.getLastRow() - 1), HWHEADER.length).getValues();
      for (var q = 0; q < recent.length; q++) {
        var x = recent[q];
        if (x[1] instanceof Date && now - x[1] < 600000 && Number(x[13]) !== 1 && String(x[2]) === clip_(a.cls, 40) && String(x[3]) === clip_(a.book, 20) && String(x[4]) === clip_(a.set, 60) &&
            String(x[7]) === acts.join(',') && hwDay_(x[9]) === due && String(x[11]) === names.join('; ') && Number(x[8]) === min && (Number(x[14]) === 1) === !!a.earlier && String(x[15] || '') === kind) return out_({ ok: true, duplicate: true });
      }
    }
    var id = 'hw' + Utilities.formatDate(now, TZ, 'yyMMddHHmmss') + Math.floor(Math.random() * 90 + 10);
    var row = [id, now, clip_(a.cls, 40), clip_(a.book, 20), clip_(a.set, 60), clip_(a.topic, 80), clip_(a.unit, 30), acts.join(','), min, due,
               clip_(a.note, 300), names.join('; '), schoolYear_(now), 0, a.earlier ? 1 : 0, kind];
    sh.appendRow(row);
    sh.getRange(sh.getLastRow(), 1, 1, HWHEADER.length).setNumberFormat('@');
    sh.getRange(sh.getLastRow(), 2).setNumberFormat('dd.mm.yyyy hh:mm'); sh.getRange(sh.getLastRow(), 9).setNumberFormat('0'); sh.getRange(sh.getLastRow(), 14, 1, 2).setNumberFormat('0');
    sh.getRange(sh.getLastRow(), 1, 1, HWHEADER.length).setValues([row]);
  } finally { lock.releaseLock(); }
  return out_({ ok: true });
}

function hwDeleteReply_(d) {
  var who = verify_(d.token);
  if (!who || !isTeacher_(who.email)) return out_({ ok: false, error: 'token' });
  var id = String(d.id || ''), found = false;
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var sh = hwSheet_();
    if (sh.getLastRow() > 1) {
      var ids = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues();
      for (var i = 0; i < ids.length; i++) if (String(ids[i][0]) === id) { sh.deleteRow(i + 2); found = true; break; }          // really removed, with the pupil names in it
    }
  } finally { lock.releaseLock(); }
  return out_({ ok: found });
}

// ---------------------------------------------------------------- board pages
// Tab "Board" (hidden): the teacher's exercise keys from the coursebooks, one row per section (long sections are
// split into parts). Book = book id (6b, 7a ...), Order = position in the book, Level = 1/2/3 (heading level),
// Content = JSON array of blocks: {t:'ref'|'li'|'p', x:text} or {t:'tbl', rows:[[cell,...],...]}.
// In a text, {{W:...}} marks the parts the teacher made white in Word (hidden by a button on the board page).
// The copyrighted book text lives only here, never in the public repository.
var BOARDSHEET = 'Board';
var BOARDHEADER = ['Book', 'Order', 'Part', 'Level', 'Heading', 'Content (JSON)'];

function boardSheet_() {
  var ss = SpreadsheetApp.getActive(), sh = ss.getSheetByName(BOARDSHEET);
  if (!sh) {
    sh = ss.insertSheet(BOARDSHEET);
    sh.appendRow(BOARDHEADER); sh.setFrozenRows(1); sh.getRange(1, 1, 1, BOARDHEADER.length).setFontWeight('bold');
    sh.getRange('A:A').setNumberFormat('@'); sh.getRange('E:F').setNumberFormat('@');
    var first = ss.getSheets().filter(function (s) { return s.getName() !== BOARDSHEET; })[0];
    if (first) ss.setActiveSheet(first);
    sh.hideSheet();
  }
  return sh;
}

// sections: [{h: heading, lvl: 1-4, blocks: [...]}, ...]; replaces everything stored for that book
function importBoardBook_(book, sections) {
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var sh = boardSheet_(), rows = [];
    sections.forEach(function (s, i) {
      var blocks = s.blocks || [], parts = [[]], size = 0;
      blocks.forEach(function (b) {
        var n = JSON.stringify(b).length;
        if (size + n > 40000 && parts[parts.length - 1].length) { parts.push([]); size = 0; }
        parts[parts.length - 1].push(b); size += n;
      });
      parts.forEach(function (p, k) { rows.push([String(book), i + 1, k + 1, Number(s.lvl) || 0, String(s.h || ''), JSON.stringify(p)]); });
    });
    if (sh.getLastRow() > 1) {                       // drop the old rows of this book
      var old = sh.getRange(2, 1, sh.getLastRow() - 1, BOARDHEADER.length).getValues().filter(function (r) { return String(r[0]) !== String(book); });
      sh.getRange(2, 1, sh.getLastRow() - 1, BOARDHEADER.length).clearContent();
      if (old.length) sh.getRange(2, 1, old.length, BOARDHEADER.length).setNumberFormat('@').setValues(old);
    }
    if (rows.length) {
      var start = sh.getLastRow() + 1, need = start + rows.length - 1;
      if (need > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), need - sh.getMaxRows() + 100);
      sh.getRange(start, 1, rows.length, BOARDHEADER.length).setNumberFormat('@').setValues(rows);
    }
    return rows.length;
  } finally { lock.releaseLock(); }
}

function boardReply_(d) {
  var who = verify_(d.token);
  if (!who || !isTeacher_(who.email)) return out_({ ok: false, error: 'token' });
  var sh = SpreadsheetApp.getActive().getSheetByName(BOARDSHEET);
  if (!sh || sh.getLastRow() < 2) return out_({ ok: true, books: [], sections: [] });
  var rows = sh.getRange(2, 1, sh.getLastRow() - 1, BOARDHEADER.length).getValues();
  if (!d.book) {                                       // list of books with their number of sections
    var cnt = {}, order = [];
    rows.forEach(function (r) { var b = String(r[0]); if (!b) return; if (!(b in cnt)) { cnt[b] = {}; order.push(b); } cnt[b][r[1]] = 1; });
    return out_({ ok: true, books: order.map(function (b) { return [b, Object.keys(cnt[b]).length]; }) });
  }
  var secs = {}, keys = [];
  rows.forEach(function (r) {
    if (String(r[0]) !== String(d.book)) return;
    var k = Number(r[1]), s = secs[k];
    if (!s) { s = secs[k] = { n: k, lvl: Number(r[3]), h: String(r[4]), parts: [] }; keys.push(k); }
    s.parts.push([Number(r[2]), String(r[5])]);
  });
  keys.sort(function (a, b) { return a - b; });
  var out = keys.map(function (k) {
    var s = secs[k], blocks = [];
    s.parts.sort(function (a, b) { return a[0] - b[0]; }).forEach(function (p) { try { blocks = blocks.concat(JSON.parse(p[1])); } catch (e) {} });
    return { lvl: s.lvl, h: s.h, blocks: blocks };
  });
  return out_({ ok: true, book: String(d.book), sections: out });
}

// ---- editing the board text on the board page ("Edit" button): one section is saved at a time.
// The first save makes a hidden backup tab "BoardOriginal" (menu: English hub > Restore board text from backup...).
var BOARD_BACKUP = 'BoardOriginal';

function boardBackup_() {
  var ss = SpreadsheetApp.getActive();
  if (ss.getSheetByName(BOARD_BACKUP)) return;
  var src = ss.getSheetByName(BOARDSHEET);
  if (!src) return;
  var first = ss.getSheets().filter(function (s) { return s.getName() !== BOARDSHEET && s.getName() !== BOARD_BACKUP; })[0];
  var c = src.copyTo(ss); c.setName(BOARD_BACKUP);
  if (first) ss.setActiveSheet(first);
  c.hideSheet();
}

// rows of the Board tab for one section (long sections are split into parts of at most 40,000 characters)
function boardRows_(book, n, s) {
  var parts = [[]], size = 0;
  (s.blocks || []).forEach(function (b) {
    var len = JSON.stringify(b).length;
    if (size + len > 40000 && parts[parts.length - 1].length) { parts.push([]); size = 0; }
    parts[parts.length - 1].push(b); size += len;
  });
  return parts.map(function (p, k) { return [String(book), n, k + 1, Number(s.lvl) || 0, String(s.h || ''), JSON.stringify(p)]; });
}

function boardSaveReply_(d) {
  var who = verify_(d.token);
  if (!who || !isTeacher_(who.email)) return out_({ ok: false, error: 'token' });
  var book = String(d.book || ''), n = Math.floor(Number(d.n)), s = d.section;
  if (!/^[0-9a-z]{1,6}$/.test(book) || !(n >= 1 && n <= 2000) || !s || !(s.blocks instanceof Array) || s.blocks.length > 3000) return out_({ ok: false, error: 'data' });
  var str = function (v, max) { return String(v == null ? '' : v).slice(0, max); };
  var blocks = [];
  for (var i = 0; i < s.blocks.length; i++) {
    var b = s.blocks[i] || {};
    if (b.t === 'tbl') {
      if (!(b.rows instanceof Array) || b.rows.length > 300) return out_({ ok: false, error: 'data' });
      blocks.push({ t: 'tbl', rows: b.rows.map(function (r) { return (r instanceof Array ? r : []).slice(0, 30).map(function (c) { return str(c, 2000); }); }) });
    } else if (b.t === 'ref' || b.t === 'p' || b.t === 'h') {       // h = a title line between exercises; keep = "belongs to the previous exercise"
      var o = { t: b.t, x: str(b.x, 4000) }; if (b.keep && b.t === 'p') o.keep = 1; blocks.push(o);
    } else if (b.t === 'li') {
      var li = { t: 'li', x: str(b.x, 4000), l: Math.max(0, Math.min(4, Math.floor(Number(b.l)) || 0)), n: str(b.n, 12) };
      if (b.r) li.r = 1;                                              // r = "numbering restarts here" (set when you type a number or press the restart button)
      blocks.push(li);
    } else return out_({ ok: false, error: 'data' });
  }
  var sec = { lvl: Math.max(0, Math.min(4, Math.floor(Number(s.lvl)) || 0)), h: str(s.h, 300), blocks: blocks };
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    boardBackup_();
    var sh = boardSheet_();
    if (sh.getLastRow() > 1) {                         // remove the old rows of this section (bottom-up)
      var ids = sh.getRange(2, 1, sh.getLastRow() - 1, 2).getValues();
      for (var r = ids.length - 1; r >= 0; r--) if (String(ids[r][0]) === book && Number(ids[r][1]) === n) sh.deleteRow(r + 2);
    }
    var rows = boardRows_(book, n, sec), start = sh.getLastRow() + 1, need = start + rows.length - 1;
    if (need > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), need - sh.getMaxRows() + 50);
    sh.getRange(start, 1, rows.length, BOARDHEADER.length).setNumberFormat('@').setValues(rows);
  } finally { lock.releaseLock(); }
  return out_({ ok: true });
}

// ---------------------------------------------------------------- board bookmarks
// Hidden tab "BoardMarks": Kind = pin (an exercise the teacher uses a lot) or stop (where a class stopped; one row per class),
// Class (stop only), Book (6b ...), Section (index of the section on the board), Exercise (its label, e.g. "Book p.20/1"), Label (text of the chip), Time.
var MARKSSHEET = 'BoardMarks', MARKSHEADER = ['Kind', 'Class', 'Book', 'Section', 'Exercise', 'Label', 'Time'];
function marksSheet_() {
  var ss = SpreadsheetApp.getActive(), sh = ss.getSheetByName(MARKSSHEET);
  if (!sh) {
    sh = ss.insertSheet(MARKSSHEET);
    sh.appendRow(MARKSHEADER); sh.setFrozenRows(1); sh.getRange(1, 1, 1, MARKSHEADER.length).setFontWeight('bold');
    sh.getRange('A:F').setNumberFormat('@');
    var first = ss.getSheets().filter(function (s) { return s.getName() !== MARKSSHEET; })[0];
    if (first) ss.setActiveSheet(first);
    sh.hideSheet();
  }
  return sh;
}
function marksList_() {
  var sh = marksSheet_();
  if (sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, MARKSHEADER.length).getValues().filter(function (r) { return r[0]; }).map(function (r) {
    return { kind: String(r[0]), cls: String(r[1]), book: String(r[2]), si: Number(r[3]) || 0, ref: String(r[4]), label: String(r[5]), t: Number(r[6]) || 0 };
  });
}
function boardMarksReply_(d) {
  var who = verify_(d.token);
  if (!who || !isTeacher_(who.email)) return out_({ ok: false, error: 'token' });
  return out_({ ok: true, marks: marksList_() });
}
function boardMarkSetReply_(d) {
  var who = verify_(d.token);
  if (!who || !isTeacher_(who.email)) return out_({ ok: false, error: 'token' });
  var m = d.mark || {}, kind = String(m.kind || ''), book = String(m.book || ''), si = Math.floor(Number(m.si)), on = d.on !== false;
  var cls = clip_(m.cls, 20), ref = clip_(m.ref, 80), label = clip_(m.label, 200);
  if ((kind !== 'pin' && kind !== 'stop') || !/^[0-9a-z]{1,6}$/.test(book) || !(si >= 0 && si <= 2000) || (kind === 'stop' && !cls)) return out_({ ok: false, error: 'data' });
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var sh = marksSheet_(), vals = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, MARKSHEADER.length).getValues() : [];
    for (var i = vals.length - 1; i >= 0; i--) {                       // remove the row this mark replaces / switches off (bottom-up)
      var r = vals[i], same = kind === 'stop' ? (String(r[0]) === 'stop' && String(r[1]) === cls)
        : (String(r[0]) === 'pin' && String(r[2]) === book && Number(r[3]) === si && String(r[4]) === ref);
      if (same) sh.deleteRow(i + 2);
    }
    if (on) {
      if (kind === 'pin' && vals.filter(function (r) { return String(r[0]) === 'pin'; }).length >= 100) return out_({ ok: false, error: 'limit' });
      var row = [kind, kind === 'stop' ? cls : '', book, si, ref, label, Date.now()], at = sh.getLastRow() + 1;
      sh.getRange(at, 1, 1, MARKSHEADER.length).setNumberFormat('@').setValues([row]);
    }
  } finally { lock.releaseLock(); }
  return out_({ ok: true, marks: marksList_() });
}

function restoreBoardOriginal() {
  var ui = SpreadsheetApp.getUi(), ss = SpreadsheetApp.getActive(), bk = ss.getSheetByName(BOARD_BACKUP);
  if (!bk || bk.getLastRow() < 2) { ui.alert('There is no board backup yet. It is made automatically when the first edit on the board page is saved.'); return; }
  if (ui.alert('Restore the board text from the backup?', 'All edits made on the board page since the backup was made will be lost.', ui.ButtonSet.YES_NO) !== ui.Button.YES) return;
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var sh = boardSheet_(), vals = bk.getRange(2, 1, bk.getLastRow() - 1, BOARDHEADER.length).getValues();
    if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, BOARDHEADER.length).clearContent();
    if (vals.length > sh.getMaxRows() - 1) sh.insertRowsAfter(sh.getMaxRows(), vals.length - sh.getMaxRows() + 50);
    sh.getRange(2, 1, vals.length, BOARDHEADER.length).setNumberFormat('@').setValues(vals);
  } finally { lock.releaseLock(); }
  ui.alert('Done. The board text is back to the backup (' + vals.length + ' rows).');
}

// All results (Results + Archive) and the Roster with activity counts, for the private Results page. Teacher only.
// rows:   [time ms, last name, first name, class, book id, unit title, activity, level 1-3, score, total, school year, category (teacher / guest / other for an account without a class, else '')]
// roster: [school year, class, name, attempts that year, last time ms (0 = never)]
function statsReply_(d) {
  var who = verify_(d.token);
  if (!who || !isTeacher_(who.email)) return out_({ ok: false, error: 'token' });
  // Puzzles (own tab) count as ACTIVITY (decision of the teacher, 13 Nov 2026): they are sent separately as prows and are added to the
  // Roster counts (activities, last practised: "Not practising"); they never enter averages, scores or the heat-map.
  var ss = SpreadsheetApp.getActive(), rows = [], prows = [], byEmail = {}, byName = {}, cats = rosterCats_();
  [SHEET, ARCHIVE, PSHEET].forEach(function (n) {
    var sh = ss.getSheetByName(n);
    if (!sh || sh.getLastRow() < 2) return;
    sh.getRange(2, 1, sh.getLastRow() - 1, 18).getValues().forEach(function (r) {
      if (!(r[0] instanceof Date) || !r[1]) return;
      var t = r[0].getTime(), y = String(r[10]);
      var ct = catFor_(cats, r[1], r[2], r[3]);                                   // a test pupil is shown WITHOUT a class and with category 'test'
      (n === PSHEET ? prows : rows).push([t, r[3], r[2], ct === 'test' ? '' : r[11], r[4], r[15], r[6], r[14], r[7], r[8], y, ct === 'test' ? 'test' : String(r[11]).trim() ? '' : ct]);
      [[byEmail, y + '|' + String(r[1]).toLowerCase()], [byName, y + '|' + nameKey_(r[2] + ' ' + r[3])]].forEach(function (p) {
        var o = p[0][p[1]] = p[0][p[1]] || { n: 0, t: 0 };
        o.n++; if (t > o.t) o.t = t;
      });
    });
  });
  var roster = [], rs = ss.getSheetByName(ROSTER);
  if (rs && rs.getLastRow() > 1) {
    rs.getRange(2, 1, rs.getLastRow() - 1, Math.max(4, Math.min(8, rs.getLastColumn()))).getValues().forEach(function (r) {
      var email = String(r[0]).trim().toLowerCase(), y = String(r[1]).trim(), cls = String(r[2]).trim(), name = String(r[3]).trim();
      if (!/^\d{4}-\d{2}$/.test(y) || !cls || !(email || name) || catOf_(r[7]) === 'test') return;                // test pupils are not on the class lists
      var a = email && byEmail[y + '|' + email], b = name && byName[y + '|' + nameKey_(name)];
      var n = (a ? a.n : 0), t = (a ? a.t : 0);
      if (b && (!a || b.n > a.n)) { n = b.n; t = b.t; }
      roster.push([y, cls, name || email, n, t]);
    });
  }
  var gy = {}; roster.forEach(function (x) { if (x[0]) gy[x[0]] = 1; }); gy[schoolYear_(new Date())] = 1;
  return out_({ ok: true, rows: rows, prows: prows, roster: roster, groups: groupsAll_(true, Object.keys(gy)) });
}
// The "Results" tab (current school year, newest first). An older layout is kept under another name;
// newer columns are added in place and the old rows get their values.
function resultsSheet_() {
  var ss = SpreadsheetApp.getActive();
  var sh = ss.getSheetByName(SHEET);
  if (sh && sh.getLastRow() > 0 &&
      sh.getRange(1, 1, 1, BASE_COLS).getValues()[0].join('|') !== HEADER.slice(0, BASE_COLS).join('|')) {
    sh.setName('Results (old ' + Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH-mm') + ')');
    sh = null;
  }
  if (!sh) sh = ss.insertSheet(SHEET, 0);
  return prepare_(sh);
}

// The hidden "Archive" tab: same columns as Results, holds earlier school years.
function archiveSheet_() {
  var ss = SpreadsheetApp.getActive();
  var sh = ss.getSheetByName(ARCHIVE) || ss.insertSheet(ARCHIVE);
  prepare_(sh);
  if (!sh.isSheetHidden()) {
    if (ss.getActiveSheet().getName() === ARCHIVE) ss.setActiveSheet(ss.getSheetByName(SHEET));
    sh.hideSheet();
  }
  return sh;
}

// The hidden "Puzzles" tab (added 15 Oct 2026): results of the online puzzles (word search, hangman, word scramble, crossword).
// Same columns as Results, but a SEPARATE tab, so averages, the heat-map and the analysis tabs are not affected. Puzzles DO count as activity:
// homework, weekly goals (count), self-regulation, and since 13 Nov 2026 the activity counts of the Results page and "Not practising";
// "My progress" and the weekly e-mail show them as a separate number.
// Score / total: hangman and scramble = words right / words; word search, crossword and tarsia = 1 / 1 when finished. Rows of leavers are
// handled by the same cleanup as Results; earlier school years stay here (every row has its school year).
var PSHEET = 'Puzzles';
var PUZZLE_ACTS = ['Word search', 'Hangman', 'Word scramble', 'Crossword', 'Tarsia', 'Mind map'];
function puzzleSheet_() {
  var ss = SpreadsheetApp.getActive();
  var sh = ss.getSheetByName(PSHEET) || ss.insertSheet(PSHEET);
  prepare_(sh);
  if (!sh.isSheetHidden()) {
    if (ss.getActiveSheet().getName() === PSHEET) ss.setActiveSheet(ss.getSheetByName(SHEET));
    sh.hideSheet();
  }
  return sh;
}
// Teacher only: the puzzle results in the same row format as `stats` (rows only, no roster).
function puzzleStatsReply_(d) {
  var who = verify_(d.token);
  if (!who || !isTeacher_(who.email)) return out_({ ok: false, error: 'token' });
  var sh = SpreadsheetApp.getActive().getSheetByName(PSHEET), rows = [], cats = rosterCats_();
  if (sh && sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, 18).getValues().forEach(function (r) {
    if (!(r[0] instanceof Date) || !r[1]) return;
    var ct = catFor_(cats, r[1], r[2], r[3]);
    rows.push([r[0].getTime(), r[3], r[2], ct === 'test' ? '' : r[11], r[4], r[15], r[6], r[14], r[7], r[8], String(r[10]), ct === 'test' ? 'test' : String(r[11]).trim() ? '' : ct]);
  });
  return out_({ ok: true, rows: rows });
}

// Makes sure a Results/Archive tab has the current header, formats and hidden helper columns.
function prepare_(sh) {
  if (sh.getLastRow() > 0 && sh.getRange(1, 1, 1, NCOLS).getValues()[0].join('|') === HEADER.join('|')) return sh;
  var older = sh.getLastRow() > 1;
  if (sh.getMaxColumns() < NCOLS) sh.insertColumnsAfter(sh.getMaxColumns(), NCOLS - sh.getMaxColumns());
  sh.getRange(1, 1, 1, NCOLS).setValues([HEADER]).setFontWeight('bold');
  sh.setFrozenRows(1);
  sh.getRange('A:A').setNumberFormat('dd.mm.yyyy hh:mm');
  sh.getRange('J:J').setNumberFormat('0%');
  sh.getRange('K:L').setNumberFormat('@');             // plain text, so "2026-27" is never turned into a date
  sh.getRange('O:O').setNumberFormat('0');
  sh.getRange('R:R').setNumberFormat('0');
  sh.hideColumns(15, 5);                               // O-S: helper columns for the analysis tabs
  if (older) fillDerived_(sh);                         // older rows get their school year / class / book / level
  return sh;
}

// Book, unit, level, "Book · Unit · Topic", level name, hard flag
function derived_(cls, unit, topic, activity) {
  var c = String(cls || '').trim();
  var book = BOOKS[c] || c || 'Other';
  var u = unitLabel_(unit || UNITS[c + '|' + String(topic || '').trim()]);
  var lv = level_(activity);
  return [book, u, lv, [book, u, String(topic || '').trim()].filter(String).join(' · '), LEVELS[lv], lv === 3 ? 1 : 0];
}

// "Unit 3" stays, "Starter"/"Revision" become "Unit 0 (...)" so they sort first.
function unitLabel_(unit) {
  var u = String(unit || '').trim();
  var m = /^unit\s*(\d+)$/i.exec(u);
  if (m) return 'Unit ' + Number(m[1]);
  if (/^(starter|revision)$/i.test(u)) return 'Unit 0 (' + u.charAt(0).toUpperCase() + u.slice(1).toLowerCase() + ')';
  return u;
}

// Difficulty of an activity: 1 words (match, quiz, flashcards), 2 sentences and the unit test, 3 the harder unit test.
function level_(activity) {
  var a = String(activity || '').trim().toLowerCase();
  if (a === 'unit test 2') return 3;
  if (a === 'quiz' || a === 'match' || a === 'flashcards') return 1;
  return 2;
}
// "2026-27" for a date between 1 Sep 2026 and 31 Aug 2027.
// Teaching groups (decision of the teacher, 26 Nov 2026: some lessons have pupils of two classes, e.g. 7.B and 7.C together). Tab "Skupine"
// of this Sheet: school year | group name | classes ("7.B; 7.C"); empty year = every year. Every pupil keeps the class of the Roster; a
// homework, test or oral grade given to the group belongs to every pupil of its classes. Only class names, no pupil data.
var GROUPS = 'Skupine', GROUPS_HEADER = ['Šolsko leto', 'Skupina', 'Razredi (ločeni s ;)'];
function groupsSheet_(create) {
  var ss = SpreadsheetApp.getActive(), sh = ss.getSheetByName(GROUPS);
  if (sh || !create) return sh;
  sh = ss.insertSheet(GROUPS); sh.appendRow(GROUPS_HEADER); sh.setFrozenRows(1); sh.getRange(1, 1, 1, 3).setFontWeight('bold'); sh.getRange('A:C').setNumberFormat('@');
  sh.appendRow(['2026-27', '7.BC', '7.B; 7.C']);                     // the first group the teacher asked for (26 Nov 2026); more are added in the Sheet
  return sh;
}
// {year: {group: [classes]}}; a row without a year is copied into every year asked for (years = list of school years)
function groupsAll_(create, years) {
  var sh = groupsSheet_(create), out = {};
  (years || []).forEach(function (y) { out[y] = {}; });
  if (!sh || sh.getLastRow() < 2) return out;
  sh.getRange(2, 1, sh.getLastRow() - 1, 3).getValues().forEach(function (r) {
    var y = String(r[0]).trim(), g = String(r[1]).trim().slice(0, 30), cs = String(r[2]).split(/[;,+]/).map(function (c) { return c.replace(/\s+/g, '').toUpperCase(); }).filter(String);
    if (!g || cs.length < 2 || cs.indexOf(g.toUpperCase()) >= 0) return;
    (y ? [y] : Object.keys(out)).forEach(function (yy) { (out[yy] = out[yy] || {})[g] = cs; });
  });
  return out;
}
function groupsOf_(year, create) { return groupsAll_(create, [year])[year] || {}; }
// does something given to aCls (a class or a group) belong to a pupil of class pCls?
function inCls_(aCls, pCls, G) { return aCls === pCls || !!(G && G[aCls] && G[aCls].indexOf(String(pCls).toUpperCase()) >= 0); }
function schoolYear_(d) {
  if (!(d instanceof Date)) return '';
  var y = Number(Utilities.formatDate(d, TZ, 'yyyy')), m = Number(Utilities.formatDate(d, TZ, 'M'));
  var start = m >= 9 ? y : y - 1;
  return start + '-' + String(start + 1).slice(2);
}

// Roster tab: A e-mail (optional), B school year (blank = any year), C real class (e.g. 7.a),
// D name as in the school register (optional; matched ignoring case, accents and word order)
function rosterRows_() {
  var sh = SpreadsheetApp.getActive().getSheetByName(ROSTER);
  if (!sh || sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, Math.max(4, Math.min(8, sh.getLastColumn()))).getValues().map(function (r) {
    return { email: String(r[0]).trim().toLowerCase(), year: String(r[1]).trim(), cls: String(r[2]).trim(),
             name: nameKey_(r[3]), test: catOf_(r[7]) === 'test' };                // test = a test pupil (Roster column H = test): has a class, but is left out of every count
  }).filter(function (r) { return (r.email || r.name) && r.cls; });
}

// Category of an account WITHOUT a class: Roster column H (teacher / guest / other). Only for rows with a name or e-mail; it never changes a pupil's class.
// Returns { byEmail: {email: 'teacher'|'guest'|'other'}, byName: {nameKey: ...} }; rows that have a class are ignored (those are pupils).
function catOf_(v) { var s = String(v || '').trim().toLowerCase(); if (!s) return ''; if (/^test/.test(s)) return 'test'; if (/^(t|u)/.test(s)) return 'teacher'; if (/^g/.test(s)) return 'guest'; return 'other'; }
function rosterCats_() {
  var sh = SpreadsheetApp.getActive().getSheetByName(ROSTER), out = { byEmail: {}, byName: {} };
  if (!sh || sh.getLastRow() < 2 || sh.getLastColumn() < 8) return out;
  sh.getRange(2, 1, sh.getLastRow() - 1, 8).getValues().forEach(function (r) {
    var c = catOf_(r[7]), email = String(r[0]).trim().toLowerCase(), key = nameKey_(r[3]);
    if (!c || !(email || key)) return;
    if (String(r[2]).trim() && c !== 'test') return;                         // a category only for people WITHOUT a class, except 'test': a test pupil has a class like everybody else
    if (email) out.byEmail[email] = c;
    if (key) out.byName[key] = c;
  });
  return out;
}
// test pupils (Roster column H = test): { byEmail, byName }; they work like a pupil of their class but are left out of every number the teacher sees
function testSet_() {
  var o = { byEmail: {}, byName: {} };
  rosterRows_().forEach(function (r) { if (!r.test) return; if (r.email) o.byEmail[r.email] = 1; if (r.name) o.byName[r.name] = 1; });
  return o;
}
function isTest_(ts, email, first, last) { return !!(ts.byEmail[String(email).toLowerCase()] || (first !== undefined && ts.byName[nameKey_(first + ' ' + last)])); }
function catFor_(cats, email, first, last) { return cats.byEmail[String(email).toLowerCase()] || cats.byName[nameKey_(first + ' ' + last)] || ''; }

// "Cretnik Sara" and "Sara Čretnik" give the same key.
function nameKey_(s) {
  return String(s || '').toLowerCase().replace(/đ/g, 'd').normalize('NFD').replace(/[̀-ͯ]/g, '')
    .split(/[^a-z0-9]+/).filter(String).sort().join(' ');
}

function classFor_(rows, email, first, last, year) {
  email = String(email).trim().toLowerCase();
  var name = nameKey_(first + ' ' + last), any = '';
  for (var i = 0; i < rows.length; i++) {
    var r = rows[i];
    if (!((r.email && r.email === email) || (r.name && r.name === name))) continue;
    if (r.year === year) return r.cls;
    if (!r.year) any = r.cls;
  }
  return any;
}

// (Re)computes columns K-R (school year, class, book, level...) for every row of a Results/Archive tab.
function fillDerived_(sh) {
  var n = sh.getLastRow() - 1;
  if (n < 1) return;
  var v = sh.getRange(2, 1, n, 14).getValues();       // A-N
  var roster = rosterRows_(), out = [];
  for (var i = 0; i < n; i++) {
    var r = v[i], y = schoolYear_(r[0]);
    out.push([y, classFor_(roster, r[1], r[2], r[3], y)].concat(derived_(r[4], r[13], r[5], r[6])));
  }
  sh.getRange(2, 11, n, 2).setNumberFormat('@');
  sh.getRange(2, 11, n, 8).setValues(out);
}
// Returns {email, first, last} from the verified token, or null.
function verify_(token) {
  if (!token || !CLIENT_ID) return null;
  // a token that was verified in the last 5 minutes is not sent to Google again (saves about half a second per request)
  var cache = CacheService.getScriptCache(), ckey = 'v' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, token)).slice(0, 40);
  try { var hit = cache.get(ckey); if (hit) { var o = JSON.parse(hit); if (o.exp > Date.now()) return o.who; } } catch (e0) {}
  var r = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(token),
                            { muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) return null;
  var t = JSON.parse(r.getContentText());
  if (t.aud !== CLIENT_ID) return null;
  if (t.iss !== 'https://accounts.google.com' && t.iss !== 'accounts.google.com') return null;
  if (Number(t.exp) * 1000 < Date.now()) return null;
  if (String(t.email_verified) !== 'true') return null;
  if (ALLOWED_DOMAIN && t.hd !== ALLOWED_DOMAIN) return null;
  var who = { email: t.email, first: t.given_name || '', last: t.family_name || '' };
  try { cache.put(ckey, JSON.stringify({ who: who, exp: Number(t.exp) * 1000 }), 300); } catch (e1) {}
  return who;
}

// Trim, cap the length, and stop spreadsheet formulas ("=...", "+...") from running.
function text_(v) {
  var s = String(v == null ? '' : v).slice(0, 80);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function out_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

// ---------------------------------------------------------------- backup to Drive
// A copy of the whole Sheet (all tabs, also the hidden ones) goes into the Drive folder "NoisyClassRoom backups" of the
// Sheet's owner, every Sunday night (a time trigger made by "Set up weekly backup") or on demand. The newest 8 copies are
// kept; older ones go to the Drive bin (they can still be restored from there for 30 days). The copies hold pupil data
// like the Sheet itself: they stay in the owner's private Drive, never shared.
var BACKUP_FOLDER = 'NoisyClassRoom backups', BACKUP_PREFIX = 'NoisyClassRoom backup ', BACKUP_KEEP = 8;

function backupFolder_() {
  var it = DriveApp.getFoldersByName(BACKUP_FOLDER);
  while (it.hasNext()) { var f = it.next(); if (!f.isTrashed()) return f; }
  return DriveApp.createFolder(BACKUP_FOLDER);
}

function doBackup_() {
  var ss = SpreadsheetApp.getActive(), folder = backupFolder_(), now = new Date();
  var name = BACKUP_PREFIX + Utilities.formatDate(now, TZ, 'yyyy-MM-dd HH.mm');
  DriveApp.getFileById(ss.getId()).makeCopy(name, folder);
  var files = [], it = folder.getFiles();
  while (it.hasNext()) { var f = it.next(); if (f.getName().indexOf(BACKUP_PREFIX) === 0) files.push(f); }
  files.sort(function (a, b) { return b.getDateCreated().getTime() - a.getDateCreated().getTime(); });
  var trashed = 0;
  for (var i = BACKUP_KEEP; i < files.length; i++) { files[i].setTrashed(true); trashed++; }
  var p = PropertiesService.getScriptProperties();
  p.setProperty('LAST_BACKUP', String(now.getTime())); p.deleteProperty('LAST_BACKUP_ERROR');
  return { name: name, kept: Math.min(files.length, BACKUP_KEEP), trashed: trashed, url: folder.getUrl() };
}

function backupLast_() {
  var p = PropertiesService.getScriptProperties(), t = Number(p.getProperty('LAST_BACKUP')) || 0;
  return t ? Utilities.formatDate(new Date(t), TZ, 'd. M. yyyy HH:mm') : '';
}

function weeklyBackup() {                                     // runs from the time trigger
  try { doBackup_(); }
  catch (e) { PropertiesService.getScriptProperties().setProperty('LAST_BACKUP_ERROR', Utilities.formatDate(new Date(), TZ, 'd. M. yyyy HH:mm') + ': ' + e); }
}

function backupNow() {
  var ui = SpreadsheetApp.getUi();
  try {
    var r = doBackup_();
    ui.alert('Backup done', r.name + '\n\nCopies kept: ' + r.kept + (r.trashed ? ' (' + r.trashed + ' older moved to the Drive bin)' : '') + '\nFolder: ' + r.url, ui.ButtonSet.OK);
    onOpen();
  } catch (e) { ui.alert('The backup did not work', String(e), ui.ButtonSet.OK); }
}

function weeklyTrigger_() {
  return ScriptApp.getProjectTriggers().filter(function (t) { return t.getHandlerFunction() === 'weeklyBackup'; });
}

function backupSetup() {
  var ui = SpreadsheetApp.getUi();
  if (weeklyTrigger_().length) { ui.alert('Weekly backup is already on', 'A copy is made every Sunday night (about 03:00). Use "Backup status" to see the last one.', ui.ButtonSet.OK); return; }
  ScriptApp.newTrigger('weeklyBackup').timeBased().onWeekDay(ScriptApp.WeekDay.SUNDAY).atHour(3).create();
  try { var r = doBackup_(); ui.alert('Weekly backup is on', 'A first copy was made now:\n' + r.name + '\n\nFrom now on a copy is made every Sunday night (about 03:00); the newest ' + BACKUP_KEEP + ' are kept.\nFolder: ' + r.url, ui.ButtonSet.OK); onOpen(); }
  catch (e) { ui.alert('Weekly backup is on, but the first copy did not work', String(e), ui.ButtonSet.OK); }
}

function backupStop() {
  var ui = SpreadsheetApp.getUi(), ts = weeklyTrigger_();
  if (!ts.length) { ui.alert('Weekly backup is not on.'); return; }
  if (ui.alert('Switch the weekly backup off?', 'Existing copies stay in Drive.', ui.ButtonSet.OK_CANCEL) !== ui.Button.OK) return;
  ts.forEach(function (t) { ScriptApp.deleteTrigger(t); });
  ui.alert('Weekly backup is off.');
}

function backupStatus() {
  var ui = SpreadsheetApp.getUi(), p = PropertiesService.getScriptProperties(), err = p.getProperty('LAST_BACKUP_ERROR');
  var n = 0, it = backupFolder_().getFiles();
  while (it.hasNext()) if (it.next().getName().indexOf(BACKUP_PREFIX) === 0) n++;
  ui.alert('Backup status', 'Weekly backup: ' + (weeklyTrigger_().length ? 'ON (every Sunday night)' : 'OFF') + '\nLast copy: ' + (backupLast_() || 'none yet') +
    '\nCopies in Drive: ' + n + ' (the newest ' + BACKUP_KEEP + ' are kept)\nFolder: ' + backupFolder_().getUrl() + (err ? '\n\nLast problem: ' + err : ''), ui.ButtonSet.OK);
}

// ---------------------------------------------------------------- health check
// Menu "English hub > Check that everything works": looks at the web app, the Sheet, the Board text, the exercise files on
// GitHub Pages, the website and the backup, and reports in plain words (OK / look at this / broken). It changes nothing.
var SITE_BASE = 'https://noisyclassroom.github.io/english-tools/';
var CLASS_IDS = ['6b', '7a', '7bc', '8a', '8b', '9a', '9b'];

function healthRun_() {
  var rep = [], add = function (lvl, text) { rep.push([lvl, text]); };
  var steps = [['The published web app', hcWebApp_], ['The Sheet', hcSheet_], ['The Board text', hcBoard_], ['Pupils and the Roster', hcPupils_],
               ['The backup', hcBackup_], ['The exercise files on GitHub', hcFiles_], ['The website', hcSite_], ['Development team section (team/)', hcTeam_]];
  steps.forEach(function (s) {
    add('head', s[0]);
    try { s[1](add); } catch (e) { add('bad', 'This check itself failed: ' + e); }
  });
  return rep;
}

// the same check, written to the execution log (Extensions > Apps Script > select healthCheckLog > Run)
function healthCheckLog() {
  healthRun_().forEach(function (r) { Logger.log((r[0] === 'head' ? '\n== ' : '[' + r[0] + '] ') + r[1]); });
}

function healthCheck() {
  var ui = SpreadsheetApp.getUi();
  SpreadsheetApp.getActive().toast('Checking everything - this takes about half a minute...', 'English hub', 30);
  var rep = healthRun_();
  var n = { ok: 0, warn: 0, bad: 0 };
  rep.forEach(function (r) { if (n[r[0]] != null) n[r[0]]++; });
  var esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); };
  var icon = { ok: '✅', warn: '⚠️', bad: '❌' };
  var html = '<div style="font:14px/1.5 Arial,sans-serif;max-width:640px"><p><b>' + (n.bad ? 'Something is broken (' + n.bad + ').' : n.warn ? 'Everything works; ' + n.warn + ' thing(s) to look at.' : 'Everything works.') +
    '</b> ' + n.ok + ' checks OK' + (n.warn ? ', ' + n.warn + ' to look at' : '') + (n.bad ? ', ' + n.bad + ' broken' : '') + '.</p>' +
    rep.map(function (r) {
      return r[0] === 'head' ? '<h3 style="margin:14px 0 4px;font-size:15px">' + esc(r[1]) + '</h3>' : '<div style="margin:2px 0 2px 4px">' + icon[r[0]] + ' ' + esc(r[1]) + '</div>';
    }).join('') + '</div>';
  ui.showModalDialog(HtmlService.createHtmlOutput(html).setWidth(700).setHeight(560), 'Health check');
}

// 1) the published web app answers and is the same version as the saved code
function hcWebApp_(add) {
  // the address the pupils' pages really use (written in exercises/tracking.js on GitHub Pages)
  var cfg = UrlFetchApp.fetch(SITE_BASE + 'exercises/tracking.js?check=' + Date.now(), { muteHttpExceptions: true }).getContentText();
  var m = /endpoint:\s*["'](https:\/\/script\.google\.com\/macros\/s\/[^"']+)["']/.exec(cfg), url = m && m[1];
  if (!url) { add('bad', 'The exercise pages (exercises/tracking.js) contain no web app address: results cannot be saved.'); return; }
  var r = UrlFetchApp.fetch(url, { method: 'post', contentType: 'text/plain', payload: JSON.stringify({ action: 'ping' }), muteHttpExceptions: true, followRedirects: true });
  var j; try { j = JSON.parse(r.getContentText()); } catch (e) { j = null; }
  if (r.getResponseCode() !== 200 || !j) { add('bad', 'The web app does not answer correctly (HTTP ' + r.getResponseCode() + '). Pupils cannot save results until this is fixed.'); return; }
  if (j.v === CODE_VERSION) add('ok', 'The web app answers and is up to date (' + CODE_VERSION + ').');
  else add('warn', 'The published web app is older than the code saved here. Publish it: Extensions > Apps Script > Deploy > Manage deployments > pencil > Version: New version > Deploy.');
}

// 2) tabs, size, teacher accounts
function hcSheet_(add) {
  var ss = SpreadsheetApp.getActive(), sheets = ss.getSheets(), names = sheets.map(function (s) { return s.getName(); });
  [[SHEET, 'results', true], [ROSTER, 'class list (Roster)', true], [BOARDSHEET, 'Board text', true]].forEach(function (t) {
    if (names.indexOf(t[0]) < 0) add('bad', 'The tab "' + t[0] + '" (' + t[1] + ') is missing.');
  });
  var rs = ss.getSheetByName(SHEET), qs = ss.getSheetByName(QSHEET), ro = ss.getSheetByName(ROSTER);
  if (rs) add('ok', 'Results: ' + Math.max(0, rs.getLastRow() - 1) + ' rows this school year' + (qs ? '; question details: ' + Math.max(0, qs.getLastRow() - 1) + ' rows.' : '.'));
  if (ro) add(ro.getLastRow() > 1 ? 'ok' : 'warn', 'Roster: ' + Math.max(0, ro.getLastRow() - 1) + ' rows' + (ro.getLastRow() > 1 ? '.' : ' - empty, so pupils have no class.'));
  var cells = sheets.reduce(function (a, s) { return a + s.getMaxRows() * s.getMaxColumns(); }, 0), pct = Math.round(cells / 100000);
  add(pct >= 85 ? 'bad' : pct >= 60 ? 'warn' : 'ok', 'The Sheet uses ' + pct + ' % of the 10 million cells Google allows' + (pct >= 60 ? ' - consider "Move earlier school years to Archive" or deleting old results.' : '.'));
  // self-regulation tabs (created when the first row is written): how much they hold, and whether the pupil prompts are on
  [[PSHEET, 'puzzle results'], [GSHEET, 'weekly goals'], [RSHEET, 'test predictions and next steps'], [CSHEET, '"I can" ratings']].forEach(function (t) {
    var sh = ss.getSheetByName(t[0]);
    if (sh) add('ok', 'The hidden tab "' + t[0] + '" (' + t[1] + '): ' + Math.max(0, sh.getLastRow() - 1) + ' rows.');
  });
  add('ok', 'Self-regulation prompts for pupils (My goal ...): ' + (srlOn_() ? 'ON.' : 'OFF (menu English hub > Self-regulation prompts).'));
  var mails = String(PropertiesService.getScriptProperties().getProperty('TEACHER_EMAILS') || '').split(/[\s,;]+/).filter(String);
  add(mails.length ? 'ok' : 'bad', mails.length ? mails.length + ' teacher account(s) are allowed (Results, Board, Today).' : 'No teacher account is set (script property TEACHER_EMAILS): the teacher pages will refuse everybody.');
  if (rs && rs.getLastRow() > 1) {
    var last = rs.getRange(2, 1).getValue();
    if (last instanceof Date) { var days = Math.floor((Date.now() - last.getTime()) / 86400000); add('ok', 'The latest result was saved ' + (days <= 0 ? 'today' : days + ' day(s) ago') + ' (' + Utilities.formatDate(last, TZ, 'd. M. yyyy HH:mm') + ').'); }
  }
}

// 3) the Board text can be read: every row is valid JSON, all seven books are there
function hcBoard_(add) {
  var sh = SpreadsheetApp.getActive().getSheetByName(BOARDSHEET);
  if (!sh || sh.getLastRow() < 2) { add('bad', 'The Board text is empty.'); return; }
  var vals = sh.getRange(2, 1, sh.getLastRow() - 1, 6).getValues(), books = {}, secs = {}, badRows = [];
  vals.forEach(function (r, i) {
    if (!r[0]) return;
    books[String(r[0])] = 1; secs[r[0] + '|' + r[1]] = 1;
    try { var p = JSON.parse(r[5]); if (!(p instanceof Array)) throw 0; } catch (e) { badRows.push(i + 2); }
  });
  var have = Object.keys(books), missing = CLASS_IDS.filter(function (b) { return !books[b]; });
  add(missing.length ? 'warn' : 'ok', 'Board: ' + Object.keys(secs).length + ' sections in ' + have.length + ' books' + (missing.length ? '; no text for: ' + missing.join(', ') + '.' : '.'));
  if (badRows.length) add('bad', 'Board rows that cannot be read (broken text): ' + badRows.slice(0, 8).join(', ') + (badRows.length > 8 ? ' ...' : '') + '. Restore them with "Restore board text from backup...".');
  var bk = SpreadsheetApp.getActive().getSheetByName(BOARD_BACKUP);
  add('ok', bk ? 'The Board backup tab exists (' + Math.max(0, bk.getLastRow() - 1) + ' rows).' : 'No Board backup yet: it is made when you save your first edit on the Board page.');
}

// 4) results from accounts that are not in the Roster (pupils who would not appear in any class)
function hcPupils_(add) {
  var rs = SpreadsheetApp.getActive().getSheetByName(SHEET);
  if (!rs || rs.getLastRow() < 2) { add('ok', 'No results yet.'); return; }
  var year = schoolYear_(new Date()), teachers = String(PropertiesService.getScriptProperties().getProperty('TEACHER_EMAILS') || '').toLowerCase().split(/[\s,;]+/).filter(String), who = {}, cats = rosterCats_(), listed = {};
  rs.getRange(2, 1, rs.getLastRow() - 1, NCOLS).getValues().forEach(function (r) {
    if (!(r[0] instanceof Date) || String(r[10]) !== year || String(r[11]).trim() || teachers.indexOf(String(r[1]).toLowerCase()) >= 0) return;
    var cat = catFor_(cats, r[1], r[2], r[3]); if (cat) { listed[String(r[1]).toLowerCase()] = cat; return; }                // teacher / guest / other: not a missing pupil
    who[String(r[1]).toLowerCase()] = String(r[3] || '') + ' ' + String(r[2] || '');
  });
  var list = Object.keys(who), nl = Object.keys(listed).length;
  if (nl) add('ok', nl + ' account(s) with results this year are listed in the Roster as teacher / guest / other (not counted as pupils).');
  if (!list.length) add('ok', 'Every other account with results this year has a class in the Roster.');
  else add('warn', list.length + ' account(s) have results but no class in the Roster: ' + list.slice(0, 8).map(function (k) { return who[k].trim() || k; }).join(', ') + (list.length > 8 ? ' ...' : '') + '. Add them to the Roster, then run "Refresh classes from Roster".');
}

// 5) the weekly backup
function hcBackup_(add) {
  var p = PropertiesService.getScriptProperties(), t = Number(p.getProperty('LAST_BACKUP')) || 0, err = p.getProperty('LAST_BACKUP_ERROR'), on = weeklyTrigger_().length > 0;
  if (!on) add('warn', 'The weekly backup is OFF. Turn it on with "Set up weekly backup".');
  if (!t) add(on ? 'warn' : 'bad', 'There is no backup copy yet.');
  else { var d = Math.floor((Date.now() - t) / 86400000); add(d > 9 ? 'bad' : 'ok', 'The last backup copy is ' + (d <= 0 ? 'from today' : d + ' day(s) old') + ' (' + backupLast_() + ')' + (d > 9 ? ' - the weekly backup is not running.' : '.')); }
  if (err) add('warn', 'The last backup problem: ' + err);
}

// 6) every exercise file on GitHub Pages exists, is not cut off and has no syntax error
function hcFiles_(add) {
  var files = [['index.html', ''], ['exercises/index.html', ''], ['exercises/classes.js', 'CLASSES'], ['exercises/tracking.js', 'TRACK_CONFIG'], ['exercises/sets.js', 'window.SETS'],
    ['exercises/hints.js', 'WORD_HINTS'], ['exercises/levels-1.js', 'EXTRA_LEVELS'], ['exercises/levels-2.js', 'EXTRA_LEVELS'], ['exercises/levels-3.js', 'EXTRA_LEVELS'], ['exercises/levels-4.js', 'EXTRA_LEVELS'], ['exercises/levels-5.js', 'EXTRA_LEVELS'], ['exercises/levels-6.js', 'EXTRA_LEVELS'],['exercises/explain.js', 'EXPLAIN'], ['exercises/cando-8b.js', 'CANDO'], ['exercises/cando-6b.js', 'CANDO'], ['exercises/cando-7a.js', 'CANDO'], ['exercises/cando-7bc.js', 'CANDO'], ['exercises/cando-8a.js', 'CANDO'], ['exercises/cando-9a.js', 'CANDO'], ['exercises/cando-9b.js', 'CANDO'],['exercises/puzzles.js', 'Puzzles'], ['exercises/tarsia.js', 'Tarsia'], ['exercises/mindmaps.js', 'MINDMAPS'], ['exercises/unitmaps-6b.js', 'UNITMAPS'], ['exercises/unitmaps-7a.js', 'UNITMAPS'], ['exercises/unitmaps-7bc.js', 'UNITMAPS'], ['exercises/unitmaps-8a.js', 'UNITMAPS'], ['exercises/unitmaps-8b.js', 'UNITMAPS'], ['exercises/grammarmaps-8b.js', 'GMAPS'], ['exercises/grammarmaps-6b.js', 'GMAPS'], ['exercises/grammarmaps-7a.js', 'GMAPS'], ['exercises/grammarmaps-7bc.js', 'GMAPS'], ['exercises/grammarmaps-8a.js', 'GMAPS'], ['exercises/grammarmaps-9a.js', 'GMAPS'], ['exercises/grammarmaps-9b.js', 'GMAPS'], ['exercises/reading-6b.js', 'READING'], ['exercises/reading-7a.js', 'READING'], ['exercises/reading-7bc.js', 'READING'], ['exercises/reading-8a.js', 'READING'], ['exercises/reading-8b.js', 'READING'], ['exercises/reading-9a.js', 'READING'], ['exercises/reading-9b.js', 'READING'], ['exercises/deepmaps.js', 'DEEPMAPS'], ['exercises/deepunits-6b.js', 'DEEPUNITS'], ['exercises/deepunits-7a.js', 'DEEPUNITS'], ['exercises/deepunits-7bc.js', 'DEEPUNITS'], ['exercises/deepunits-8a.js', 'DEEPUNITS'], ['exercises/deepunits-8b.js', 'DEEPUNITS'], ['exercises/deepunits-9a.js', 'DEEPUNITS'], ['exercises/deepunits-9b.js', 'DEEPUNITS'], ['exercises/unitmaps-9a.js', 'UNITMAPS'], ['exercises/unitmaps-9b.js', 'UNITMAPS'], ['mindmap/index.html', ''], ['puzzles/index.html', ''], ['tests/index.html', ''], ['vendor/qrcode.min.js', 'qrcode'], ['results/index.html', ''], ['board/index.html', ''], ['today/index.html', ''], ['duel/index.html', '']];
  CLASS_IDS.forEach(function (id) {
    [['class-', 'CLASS_SETS'], ['hard-', 'HARD_TESTS'], ['more-', 'MORE_SETS'], ['more2-', 'MORE2_SETS'], ['grammar-', 'GRAMMAR']].forEach(function (f) { files.push(['exercises/' + f[0] + id + '.js', f[1]]); });
  });
  var res = UrlFetchApp.fetchAll(files.map(function (f) { return { url: SITE_BASE + f[0] + '?check=' + Date.now(), muteHttpExceptions: true }; })), bad = [];
  res.forEach(function (r, i) {
    var f = files[i], code = r.getResponseCode(), txt = code === 200 ? r.getContentText() : '';
    if (code !== 200) { bad.push(f[0] + ' (not found, HTTP ' + code + ')'); return; }
    if (f[1] && txt.indexOf(f[1]) < 0) { bad.push(f[0] + ' (does not look right)'); return; }
    if (/\.js$/.test(f[0])) { try { new Function(txt); } catch (e) { bad.push(f[0] + ' (syntax error: ' + e.message + ')'); } }
  });
  if (!bad.length) add('ok', 'All ' + files.length + ' files of the exercise pages are on GitHub Pages and readable.');
  else bad.forEach(function (b) { add('bad', 'Problem with ' + b + '. Pupils may see an error on that page.'); });
}

// 7) the public website answers
function hcSite_(add) {
  var r = UrlFetchApp.fetch('https://noisy.splet.arnes.si/', { muteHttpExceptions: true, followRedirects: true });
  add(r.getResponseCode() === 200 ? 'ok' : 'bad', r.getResponseCode() === 200 ? 'The website noisy.splet.arnes.si answers.' : 'The website answers with HTTP ' + r.getResponseCode() + '.');
}

// ---------------------------------------------------------------- self-regulation (SELF-REGULATION-PLAN.md, features 1-4)
// The new pupil prompts are OFF until the teacher switches them on (menu "English hub > Self-regulation prompts", script property
// SRL_ON = 1): while off, pupilhome answers {on:false}, nothing is stored and `goalset` refuses.
// Feature 1 "My goal": hidden tab Goals (one row per pupil and week; picking again overwrites it). Whether a goal was reached is
// COMPUTED from Results / Puzzles / Questions, never stored. Types: score (best result of the week in a unit >= target %: 65, 80 or 90),
// count (target activities this week: 3, 5 or 10; puzzles count too), mistakes (no open mistakes left in a unit; for an older week:
// a "Mistakes practice" of that unit was done), finish (all of the unit's activities done this week; target = how many there are).
var GSHEET = 'Goals';
var GHEADER = ['Time', 'School year', 'E-mail', 'Class', 'Week start', 'Type', 'Book', 'Set', 'Topic', 'Target'];
var GOAL_TARGETS = { score: [65, 80, 90], count: [3, 5, 10], mistakes: [0] };
var UNIT_ACTS = ['Match', 'Quiz', 'Fill the gap', 'Unit test', 'Unit test 2'];

function srlOn_() { return PropertiesService.getScriptProperties().getProperty('SRL_ON') === '1'; }

function goalsSheet_() {
  var ss = SpreadsheetApp.getActive(), sh = ss.getSheetByName(GSHEET);
  if (!sh) {
    sh = ss.insertSheet(GSHEET); sh.appendRow(GHEADER); sh.setFrozenRows(1); sh.getRange(1, 1, 1, GHEADER.length).setFontWeight('bold');
    sh.getRange('A:A').setNumberFormat('dd.mm.yyyy hh:mm'); sh.getRange('B:I').setNumberFormat('@'); sh.getRange('J:J').setNumberFormat('0');
    var first = ss.getSheets().filter(function (s) { return s.getName() !== GSHEET; })[0]; if (first) ss.setActiveSheet(first);
    sh.hideSheet();
  }
  return sh;
}

// 'yyyy-MM-dd' of the Monday of the week that contains ms; and the [start, end) milliseconds of such a week
function srlWeek_(ms) {
  var noon = Utilities.parseDate(Utilities.formatDate(new Date(ms), TZ, 'yyyy-MM-dd') + ' 12:00', TZ, 'yyyy-MM-dd HH:mm').getTime();
  return Utilities.formatDate(new Date(noon - (Number(Utilities.formatDate(new Date(ms), TZ, 'u')) - 1) * 86400000), TZ, 'yyyy-MM-dd');
}
function srlWeekRange_(ymd) {
  var s = Utilities.parseDate(ymd + ' 00:00', TZ, 'yyyy-MM-dd HH:mm').getTime();
  var next = Utilities.formatDate(new Date(s + 7 * 86400000 + 12 * 3600000), TZ, 'yyyy-MM-dd');
  return [s, Utilities.parseDate(next + ' 00:00', TZ, 'yyyy-MM-dd HH:mm').getTime()];
}

// the week of a Goals row as 'yyyy-MM-dd': Sheets may turn the text into a real date, so accept both
function srlWk_(v) { return v instanceof Date ? Utilities.formatDate(v, TZ, 'yyyy-MM-dd') : String(v).trim(); }

function srlGoals_(email, year) {
  var sh = SpreadsheetApp.getActive().getSheetByName(GSHEET), out = [];
  if (!sh || sh.getLastRow() < 2) return out;
  sh.getRange(2, 1, sh.getLastRow() - 1, GHEADER.length).getValues().forEach(function (r, i) {
    if (String(r[2]).toLowerCase() !== email || String(r[1]) !== year) return;
    out.push({ rowNo: i + 2, week: srlWk_(r[4]), type: String(r[5]), book: String(r[6]), set: String(r[7]), topic: String(r[8]), target: Number(r[9]) });
  });
  return out;
}

// the pupil's own finished activities (Results + Puzzles) since fromMs
function srlRows_(email, fromMs) {
  var out = [], ss = SpreadsheetApp.getActive();
  [SHEET, PSHEET].forEach(function (n) {
    var sh = ss.getSheetByName(n); if (!sh || sh.getLastRow() < 2) return;
    sh.getRange(2, 1, sh.getLastRow() - 1, 9).getValues().forEach(function (r) {
      if (r[0] instanceof Date && r[8] > 0 && String(r[1]).toLowerCase() === email && r[0].getTime() >= fromMs) out.push({ t: r[0].getTime(), book: String(r[4]), topic: String(r[5]), act: String(r[6]), p: r[7] / r[8] });
    });
  });
  return out;
}

// open mistakes of one pupil per unit: { 'book\u0001unit title': number } (the same rule as "My mistakes": the latest answer was wrong)
function openMistakesMap_(email) {
  var ss = SpreadsheetApp.getActive(), rs = ss.getSheetByName(SHEET), qs = ss.getSheetByName(QSHEET), map = {};
  if (!rs || !qs || rs.getLastRow() < 2 || qs.getLastRow() < 2) return map;
  var n = rs.getLastRow() - 1, mails = rs.getRange(2, 2, n, 1).getValues(), rids = rs.getRange(2, NCOLS, n, 1).getValues(), ids = {}, agg = {};
  for (var i = 0; i < n; i++) if (rids[i][0] && String(mails[i][0]).toLowerCase() === email) ids[String(rids[i][0])] = 1;
  qs.getRange(2, 1, qs.getLastRow() - 1, QHEADER.length).getValues().forEach(function (r) {
    if (!ids[String(r[1])]) return;
    var unit = String(r[2]) + '\u0001' + String(r[3]), k = unit + '\u0002' + r[5] + '\u0001' + r[6], t = r[0] instanceof Date ? r[0].getTime() : 0, o = agg[k];
    if (!o) o = agg[k] = { unit: unit, act: '', t: 0, ok: 1 };
    if (String(r[4]) !== MISTAKES_ACT && !o.act) o.act = String(r[4]);
    if (t >= o.t) { o.t = t; o.ok = Number(r[8]) ? 1 : 0; }
  });
  Object.keys(agg).forEach(function (k) { var o = agg[k]; if (!o.ok && o.act) map[o.unit] = (map[o.unit] || 0) + 1; });
  return map;
}

// how far a goal got: { cur, reached } (openMap = live open mistakes, only for a goal of this week)
function srlEval_(g, rows, openMap) {
  var rg = srlWeekRange_(g.week), cur = 0, reached = false;
  var sub = rows.filter(function (r) { return r.t >= rg[0] && r.t < rg[1]; });
  var mine = sub.filter(function (r) { return r.book === g.book && r.topic === g.topic; });
  if (g.type === 'count') { cur = sub.length; reached = cur >= g.target; }
  else if (g.type === 'score') { var best = 0; mine.forEach(function (r) { if (PUZZLE_ACTS.indexOf(r.act) < 0 && r.p > best) best = r.p; }); cur = Math.round(best * 100); reached = cur >= g.target; }
  else if (g.type === 'finish') { var seen = {}; mine.forEach(function (r) { if (UNIT_ACTS.indexOf(r.act) >= 0) seen[r.act] = 1; }); cur = Object.keys(seen).length; reached = cur >= g.target; }
  else if (g.type === 'mistakes') {
    if (openMap) { cur = openMap[g.book + '\u0001' + g.topic] || 0; reached = cur === 0; }
    else { reached = mine.some(function (r) { return r.act === MISTAKES_ACT; }); cur = reached ? 0 : null; }
  }
  return { week: g.week, type: g.type, book: g.book, set: g.set, topic: g.topic, target: g.target, cur: cur, reached: reached };
}

// what the pupil's page needs: this week's goal with its progress, last week's goal, and how many goals were reached this school year
function srlState_(who) {
  var email = String(who.email).toLowerCase(), now = Date.now(), year = schoolYear_(new Date(now)), weekNow = srlWeek_(now);
  var goals = srlGoals_(email, year), cur = null, last = null;
  // the pupil may not open the app every week: "last" is the most recent EARLIER goal, whichever week it was
  goals.forEach(function (g) { if (g.week === weekNow) cur = g; else if (g.week < weekNow && (!last || g.week > last.week)) last = g; });
  var st = { on: true, week: weekNow, goal: null, last: null, reached: 0, total: goals.length };
  if (!goals.length) return st;
  var from = Math.min.apply(null, goals.map(function (g) { return srlWeekRange_(g.week)[0]; })), rows = srlRows_(email, from);
  var openMap = cur && cur.type === 'mistakes' ? openMistakesMap_(email) : null;
  goals.forEach(function (g) { if (srlEval_(g, rows, g === cur ? openMap : null).reached) st.reached++; });
  if (cur) st.goal = srlEval_(cur, rows, openMap);
  if (last) st.last = srlEval_(last, rows, null);
  return st;
}

function goalSetReply_(d) {
  var who = verify_(d.token);
  if (!who) return out_({ ok: false, error: 'token' });
  if (!srlOn_()) return out_({ ok: false, error: 'off' });
  var g = d.goal || {}, type = String(g.type), target = Math.round(Number(g.target));
  var book = clip_(g.book, 20), set = clip_(g.set, 60), topic = clip_(g.topic, 120);
  var okT = type === 'finish' ? (target >= 1 && target <= 6) : (GOAL_TARGETS[type] && GOAL_TARGETS[type].indexOf(target) >= 0);
  if (!okT || (type !== 'count' && (BOOK_IDS.indexOf(book) < 1 || !topic))) return out_({ ok: false, error: 'data' });
  if (type === 'count') { book = ''; set = ''; topic = ''; }
  var email = String(who.email).toLowerCase(), now = new Date(), year = schoolYear_(now), week = srlWeek_(now.getTime());
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var sh = goalsSheet_(), cls = classFor_(rosterRows_(), who.email, who.first, who.last, year);
    var row = [now, year, email, cls, week, type, book, set, topic, target], mine = srlGoals_(email, year).filter(function (x) { return x.week === week; })[0];
    var at = mine ? sh.getRange(mine.rowNo, 1, 1, GHEADER.length) : sh.getRange(sh.getLastRow() + 1, 1, 1, GHEADER.length);
    at.setNumberFormats([['dd.mm.yyyy hh:mm', '@', '@', '@', '@', '@', '@', '@', '@', '0']]);       // text first, so the week stays '2026-10-19' and is not turned into a date
    at.setValues([row]);
  } finally { lock.releaseLock(); }
  var st; try { st = srlState_(who); } catch (e) { st = { on: true, week: week, goal: { week: week, type: type, book: book, set: set, topic: topic, target: target, cur: 0, reached: false }, last: null, reached: 0, total: 1 }; }   // the goal IS saved: never show an error for a failed progress calculation
  return out_({ ok: true, srl: st });
}

// Features 2 and 3: "How sure are you?" before a Unit test / Unit test 2 / Grammar quick check and "Next I will..." after it.
// Hidden tab Reflections: [time, school year, RESULT ID, kind, value, extra]; no name or e-mail in the row (it is linked to its result
// like the question rows, and the leavers cleanup removes it with the result). kind = confidence: value 1-4 (not sure ... very sure),
// extra = the percentage the pupil aimed for (65 / 80 / 90); kind = next: value = the choice, extra empty. Nothing is typed by the pupil.
var RSHEET = 'Reflections';
var RHEADER = ['Time', 'School year', 'Result id', 'Kind', 'Value', 'Extra'];
var REFLECT_ACTS = ['Unit test', 'Unit test 2', 'Grammar quick check'];
var NEXT_CHOICES = ['mistakes', 'grammar', 'words', 'harder', 'happy'];

function reflectionsSheet_() {
  var ss = SpreadsheetApp.getActive(), sh = ss.getSheetByName(RSHEET);
  if (!sh) {
    sh = ss.insertSheet(RSHEET); sh.appendRow(RHEADER); sh.setFrozenRows(1); sh.getRange(1, 1, 1, RHEADER.length).setFontWeight('bold');
    sh.getRange('A:A').setNumberFormat('dd.mm.yyyy hh:mm'); sh.getRange('B:E').setNumberFormat('@'); sh.getRange('F:F').setNumberFormat('@');
    var first = ss.getSheets().filter(function (s) { return s.getName() !== RSHEET; })[0]; if (first) ss.setActiveSheet(first);
    sh.hideSheet();
  }
  return sh;
}

// the choice after a test ("Next I will..."), linked to the pupil's own result; the pupil's page sends it once the result is saved
function reflectSetReply_(d) {
  var who = verify_(d.token);
  if (!who) return out_({ ok: false, error: 'token' });
  if (!srlOn_()) return out_({ ok: false, error: 'off' });
  var rid = clip_(d.rid, 40), value = String(d.value);
  if (!rid || NEXT_CHOICES.indexOf(value) < 0) return out_({ ok: false, error: 'data' });
  var ss = SpreadsheetApp.getActive(), rs = ss.getSheetByName(SHEET), email = String(who.email).toLowerCase(), mine = false;
  if (rs && rs.getLastRow() > 1) {                                        // the result must be this pupil's own and a test
    var n = Math.min(rs.getLastRow() - 1, 400), top = rs.getRange(2, 1, n, NCOLS).getValues();
    for (var i = 0; i < top.length; i++) if (String(top[i][NCOLS - 1]) === rid && String(top[i][1]).toLowerCase() === email && REFLECT_ACTS.indexOf(String(top[i][6])) >= 0) { mine = true; break; }
  }
  if (!mine) return out_({ ok: false, error: 'noresult' });
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var sh = reflectionsSheet_(), now = new Date(), row = [now, schoolYear_(now), rid, 'next', value, ''], found = 0;
    if (sh.getLastRow() > 1) sh.getRange(2, 3, sh.getLastRow() - 1, 2).getValues().forEach(function (r, i) { if (!found && String(r[0]) === rid && String(r[1]) === 'next') found = i + 2; });
    if (found) sh.getRange(found, 1, 1, RHEADER.length).setValues([row]); else { sh.appendRow(row); sh.getRange(sh.getLastRow(), 1, 1, RHEADER.length).setValues([row]); }
  } finally { lock.releaseLock(); }
  return out_({ ok: true });
}

// Feature 4 "I can": the pupil rates 3-4 can-do statements per unit (texts in exercises/cando-<class id>.js) on the school's scale
// 1 Not yet (Še ne) / 2 With help (S pomočjo) / 3 On my own (Sam/a). Hidden tab CanDo: [time, school year, e-mail, class, book, unit id,
// statement number, rating]; every save appends rows, so the first and the latest rating of a statement can be compared.
var CSHEET = 'CanDo';
var CHEADER = ['Time', 'School year', 'E-mail', 'Class', 'Book', 'Unit', 'Statement', 'Rating'];

function canDoSheet_() {
  var ss = SpreadsheetApp.getActive(), sh = ss.getSheetByName(CSHEET);
  if (!sh) {
    sh = ss.insertSheet(CSHEET); sh.appendRow(CHEADER); sh.setFrozenRows(1); sh.getRange(1, 1, 1, CHEADER.length).setFontWeight('bold');
    sh.getRange('A:A').setNumberFormat('dd.mm.yyyy hh:mm'); sh.getRange('B:F').setNumberFormat('@'); sh.getRange('G:H').setNumberFormat('0');
    var first = ss.getSheets().filter(function (s) { return s.getName() !== CSHEET; })[0]; if (first) ss.setActiveSheet(first);
    sh.hideSheet();
  }
  return sh;
}

// one pupil's ratings of one unit: { statement number: { first, last, t (ms of the latest) } }
function canDoFor_(email, year, book, unit) {
  var sh = SpreadsheetApp.getActive().getSheetByName(CSHEET), out = {};
  if (!sh || sh.getLastRow() < 2) return out;
  sh.getRange(2, 1, sh.getLastRow() - 1, CHEADER.length).getValues().forEach(function (r) {
    if (String(r[2]).toLowerCase() !== email || String(r[1]) !== year || String(r[4]) !== book || String(r[5]) !== unit || !(r[0] instanceof Date)) return;
    var i = Number(r[6]), t = r[0].getTime(), o = out[i] = out[i] || { first: Number(r[7]), firstT: t, last: Number(r[7]), t: t };
    if (t < o.firstT) { o.first = Number(r[7]); o.firstT = t; }
    if (t >= o.t) { o.last = Number(r[7]); o.t = t; }
  });
  return out;
}

function canDoGetReply_(d) {
  var who = verify_(d.token);
  if (!who) return out_({ ok: false, error: 'token' });
  if (!srlOn_()) return out_({ ok: false, error: 'off' });
  var book = clip_(d.book, 20), unit = clip_(d.unit, 60);
  if (BOOK_IDS.indexOf(book) < 1 || !unit) return out_({ ok: false, error: 'data' });
  return out_({ ok: true, items: canDoFor_(String(who.email).toLowerCase(), schoolYear_(new Date()), book, unit) });
}

function canDoSetReply_(d) {
  var who = verify_(d.token);
  if (!who) return out_({ ok: false, error: 'token' });
  if (!srlOn_()) return out_({ ok: false, error: 'off' });
  var book = clip_(d.book, 20), unit = clip_(d.unit, 60), rs = d.ratings instanceof Array ? d.ratings.slice(0, 10) : [];
  var good = rs.filter(function (x) { return x && Math.round(x.i) >= 0 && Math.round(x.i) <= 9 && [1, 2, 3].indexOf(Math.round(x.r)) >= 0; });
  if (BOOK_IDS.indexOf(book) < 1 || !unit || !good.length) return out_({ ok: false, error: 'data' });
  var email = String(who.email).toLowerCase(), now = new Date(), year = schoolYear_(now);
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var sh = canDoSheet_(), cls = classFor_(rosterRows_(), who.email, who.first, who.last, year);
    var rows = good.map(function (x) { return [now, year, email, cls, book, unit, Math.round(x.i), Math.round(x.r)]; });
    sh.getRange(sh.getLastRow() + 1, 1, rows.length, CHEADER.length).setValues(rows);
  } finally { lock.releaseLock(); }
  return out_({ ok: true, items: canDoFor_(email, year, book, unit) });
}

// teacher only: every rating with the pupil's name and class (for the pupil detail in Results, later the Self-regulation tab)
function canDoStatsReply_(d) {
  var who = verify_(d.token);
  if (!who || !isTeacher_(who.email)) return out_({ ok: false, error: 'token' });
  var ss = SpreadsheetApp.getActive(), sh = ss.getSheetByName(CSHEET), rows = [];
  if (!sh || sh.getLastRow() < 2) return out_({ ok: true, rows: rows });
  var rs = ss.getSheetByName(SHEET), names = {};
  if (rs && rs.getLastRow() > 1) rs.getRange(2, 2, rs.getLastRow() - 1, 3).getValues().forEach(function (r) { var k = String(r[0]).toLowerCase(); if (k && !names[k]) names[k] = [String(r[2]), String(r[1])]; });
  sh.getRange(2, 1, sh.getLastRow() - 1, CHEADER.length).getValues().forEach(function (r) {
    if (!(r[0] instanceof Date)) return;
    var nm = names[String(r[2]).toLowerCase()] || ['', ''];
    rows.push([r[0].getTime(), nm[0], nm[1], String(r[3]), String(r[4]), String(r[5]), Number(r[6]), Number(r[7]), String(r[1])]);
  });
  return out_({ ok: true, rows: rows });
}

// Feature 5 (teacher): anonymous self-regulation indicators per class and week, for the Results tab "Self-regulation" and the Team report.
// Nothing with a name or e-mail leaves the script: only counts (the e-mails are used here to count DISTINCT pupils). d = {token, year,
// from, to (ms, optional)}. Answer: cells = [{cls, wk, ...counts}] where wk is the Monday of the week or '*' (the whole period) and cls is
// the class or '*' (all classes), pupilsIn = {cls: number of pupils in the Roster}. "Self-started" = an activity that was not part of an
// open homework of that pupil's class at that moment. Prediction matched = sure (3-4) and reached the aimed % or not sure (1-2) and did not.
// Goals: reached is computed like for the pupil (a "clear my mistakes" goal counts when a Mistakes practice of that unit was done).
// "I can" is counted for the whole school year (not by dates): ratings first vs latest per statement.
function srlStatsReply_(d) {
  var who = verify_(d.token);
  if (!who || !isTeacher_(who.email)) return out_({ ok: false, error: 'token' });
  var year = clip_(d.year, 10) || schoolYear_(new Date()), from = Number(d.from) || 0, to = Number(d.to) || 0;
  var ss = SpreadsheetApp.getActive(), agg = {}, wkCache = {}, rowsBy = {}, ridInfo = {}, weeks = {}, tst = testSet_();
  var inRange = function (t) { return t >= from && (!to || t < to) && schoolYear_(new Date(t)) === year; };
  var weekOf = function (t) { var day = Utilities.formatDate(new Date(t), TZ, 'yyyy-MM-dd'); return wkCache[day] || (wkCache[day] = srlWeek_(t)); };
  var cell = function (cls, wk) {
    var k = cls + '\u0001' + wk;
    return agg[k] || (agg[k] = { cls: cls, wk: wk, acts: 0, self: 0, pup: {}, selfPup: {}, mist: {}, lvl: 0, hard: 0, pn: 0, pm: 0,
      goalPup: {}, goals: 0, goalsOk: 0, next: {}, cdN: 0, cdFirst: 0, cdLast: 0, cdTwo: 0, cdUp: 0 });
  };
  var each = function (cls, wk, fn) { [cell(cls, wk), cell(cls, '*'), cell('*', wk), cell('*', '*')].forEach(fn); };
  var tot = function (cls, fn) { [cell(cls, '*'), cell('*', '*')].forEach(fn); };

  // open homework per book + topic (this school year)
  var hwBy = {};
  hwAll_().forEach(function (a) { if (a.year && a.year !== year) return; (hwBy[a.book + '\u0001' + a.topic] = hwBy[a.book + '\u0001' + a.topic] || []).push(a); });
  var isHw = function (cls, nk, book, topic, act, t) {
    var list = hwBy[book + '\u0001' + topic] || [];
    for (var i = 0; i < list.length; i++) {
      var a = list[i];
      if (a.cls !== cls || t < a.created || (a.dueEnd > 0 && t > a.dueEnd)) continue;
      if (a.names.length && a.keys.indexOf(nk) < 0) continue;
      for (var j = 0; j < a.acts.length; j++) if (HW_ACTS[a.acts[j]] === act) return true;
    }
    return false;
  };

  // finished activities (Results + Puzzles)
  [SHEET, PSHEET].forEach(function (n) {
    var sh = ss.getSheetByName(n); if (!sh || sh.getLastRow() < 2) return;
    var w = Math.min(NCOLS, sh.getLastColumn());
    sh.getRange(2, 1, sh.getLastRow() - 1, w).getValues().forEach(function (r) {
      if (!(r[0] instanceof Date) || !(r[8] > 0) || isTest_(tst, r[1], r[2], r[3])) return;
      var t = r[0].getTime(), email = String(r[1]).toLowerCase(), act = String(r[6]), cls = String(r[11] || '').trim(), puzzle = n === PSHEET;
      (rowsBy[email] = rowsBy[email] || []).push({ t: t, book: String(r[4]), topic: String(r[5]), act: act, p: r[7] / r[8] });
      if (!puzzle && w >= NCOLS && r[NCOLS - 1]) ridInfo[String(r[NCOLS - 1])] = { t: t, cls: cls, p: r[7] / r[8] };
      if (!cls || !inRange(t)) return;                                  // only pupils with a class (teachers, guests and unlisted accounts are not part of the team numbers)
      var wk = weekOf(t), self = !isHw(cls, nameKey_(r[2] + ' ' + r[3]), String(r[4]), String(r[5]), act, t), lvl = !puzzle && w > 14 ? Number(r[14]) : 0;
      weeks[wk] = 1;
      each(cls, wk, function (c) {
        c.acts++; c.pup[email] = 1;
        if (self) { c.self++; c.selfPup[email] = 1; }
        if (act === MISTAKES_ACT) c.mist[email] = 1;
        if (lvl >= 1 && lvl <= 3) { c.lvl++; if (lvl >= 2) c.hard++; }
      });
    });
  });

  // predictions and next steps (linked to their result)
  var rf = ss.getSheetByName(RSHEET);
  if (rf && rf.getLastRow() > 1) rf.getRange(2, 1, rf.getLastRow() - 1, RHEADER.length).getValues().forEach(function (r) {
    var info = ridInfo[String(r[2])]; if (!info || !info.cls || !inRange(info.t)) return;
    var wk = weekOf(info.t), kind = String(r[3]);
    if (kind === 'confidence') {
      var sure = Number(r[4]) >= 3, aim = Number(r[5]) || 80, hit = info.p * 100 >= aim - 1e-9;
      each(info.cls, wk, function (c) { c.pn++; if (sure === hit) c.pm++; });
    } else if (kind === 'next') each(info.cls, wk, function (c) { c.next[String(r[4])] = (c.next[String(r[4])] || 0) + 1; });
  });

  // weekly goals
  var gs = ss.getSheetByName(GSHEET);
  if (gs && gs.getLastRow() > 1) gs.getRange(2, 1, gs.getLastRow() - 1, GHEADER.length).getValues().forEach(function (r) {
    if (String(r[1]) !== year) return;
    var g = { week: srlWk_(r[4]), type: String(r[5]), book: String(r[6]), set: String(r[7]), topic: String(r[8]), target: Number(r[9]) }, rg = srlWeekRange_(g.week);
    if (rg[1] <= from || (to && rg[0] >= to)) return;
    var email = String(r[2]).toLowerCase(), cls = String(r[3]).trim(); if (isTest_(tst, email)) return;
    var ok = srlEval_(g, rowsBy[email] || [], null).reached;
    if (!cls) return;
    weeks[g.week] = 1;
    each(cls, g.week, function (c) { c.goals++; c.goalPup[email] = 1; if (ok) c.goalsOk++; });
  });

  // "I can": first vs latest rating of every statement (whole school year)
  var cs = ss.getSheetByName(CSHEET), cd = {};
  if (cs && cs.getLastRow() > 1) cs.getRange(2, 1, cs.getLastRow() - 1, CHEADER.length).getValues().forEach(function (r) {
    if (!(r[0] instanceof Date) || String(r[1]) !== year || !String(r[3]).trim() || isTest_(tst, r[2])) return;
    var k = String(r[2]).toLowerCase() + '\u0001' + r[4] + '\u0001' + r[5] + '\u0001' + r[6], t = r[0].getTime(), o = cd[k] = cd[k] || { cls: String(r[3]).trim(), n: 0, f: 0, ft: Infinity, l: 0, lt: -1 };
    o.n++; if (t < o.ft) { o.ft = t; o.f = Number(r[7]); } if (t >= o.lt) { o.lt = t; o.l = Number(r[7]); }
  });
  Object.keys(cd).forEach(function (k) {
    var o = cd[k]; tot(o.cls, function (c) { c.cdN++; if (o.f === 3) c.cdFirst++; if (o.l === 3) c.cdLast++; if (o.n > 1) { c.cdTwo++; if (o.l > o.f) c.cdUp++; } });
  });

  // pupils per class (Roster of this year)
  var pupilsIn = { '*': 0 }, seen = {};
  rosterRows_().forEach(function (r) {
    if ((r.year && r.year !== year) || r.test) return;
    var k = (r.email || r.name) + '\u0001' + r.cls; if (seen[k]) return; seen[k] = 1;
    pupilsIn[r.cls] = (pupilsIn[r.cls] || 0) + 1; pupilsIn['*']++;
  });

  var cells = Object.keys(agg).map(function (k) {
    var c = agg[k];
    return { cls: c.cls, wk: c.wk, acts: c.acts, self: c.self, pup: Object.keys(c.pup).length, selfPup: Object.keys(c.selfPup).length, mist: Object.keys(c.mist).length,
      lvl: c.lvl, hard: c.hard, pn: c.pn, pm: c.pm, goalPup: Object.keys(c.goalPup).length, goals: c.goals, goalsOk: c.goalsOk, next: c.next,
      cdN: c.cdN, cdFirst: c.cdFirst, cdLast: c.cdLast, cdTwo: c.cdTwo, cdUp: c.cdUp };
  });
  return out_({ ok: true, year: year, cells: cells, pupilsIn: pupilsIn, weeks: Object.keys(weeks).sort() });
}

// the units where this pupil has open mistakes: { ok, units: [{book, topic, n}] } (most first)
function goalMistakesReply_(d) {
  var who = verify_(d.token);
  if (!who) return out_({ ok: false, error: 'token' });
  if (!srlOn_()) return out_({ ok: false, error: 'off' });
  var map = openMistakesMap_(String(who.email).toLowerCase());
  return out_({ ok: true, units: Object.keys(map).map(function (k) { var p = k.split('\u0001'); return { book: p[0], topic: p[1], n: map[k] }; }).sort(function (a, b) { return b.n - a.n; }).slice(0, 40) });
}

// a dry run for the editor (Run > srlSelfTestLog): week helpers and the goal rules on made-up rows; reads and writes nothing
function srlSelfTestLog() {
  var now = Date.now(), w = srlWeek_(now), rg = srlWeekRange_(w);
  Logger.log('this week: ' + w + ' (' + Utilities.formatDate(new Date(rg[0]), TZ, 'EEE d.M. HH:mm') + ' to ' + Utilities.formatDate(new Date(rg[1]), TZ, 'EEE d.M. HH:mm') + '), last week: ' + srlWeek_(rg[0] - 12 * 3600000) + ', length ' + Math.round((rg[1] - rg[0]) / 3600000) + ' h');
  var rows = [{ t: rg[0] + 3600000, book: '8b', topic: 'My life', act: 'Quiz', p: 0.7 }, { t: rg[0] + 7200000, book: '8b', topic: 'My life', act: 'Unit test', p: 0.9 },
              { t: rg[0] + 9000000, book: '8b', topic: 'My life', act: 'Word search', p: 1 }, { t: rg[0] - 3600000, book: '8b', topic: 'My life', act: 'Quiz', p: 1 }];
  [{ type: 'score', target: 80 }, { type: 'score', target: 90 }, { type: 'count', target: 3 }, { type: 'finish', target: 2 }, { type: 'finish', target: 3 }, { type: 'mistakes', target: 0 }].forEach(function (g) {
    g.week = w; g.book = g.type === 'count' ? '' : '8b'; g.topic = g.type === 'count' ? '' : 'My life'; g.set = '';
    var a = srlEval_(g, rows, null), b = g.type === 'mistakes' ? srlEval_(g, rows, { '8b\u0001My life': 2 }) : null;
    Logger.log(g.type + ' ' + g.target + ' -> cur ' + a.cur + ' reached ' + a.reached + (b ? ' | with 2 open mistakes: cur ' + b.cur + ' reached ' + b.reached : ''));
  });
  Logger.log('expected: score80 cur 90 reached; score90 reached (90); count3 cur 3 reached (the puzzle counts, last week row does not); finish2 cur 2 reached; finish3 cur 2 not reached; mistakes without map: not reached; with 2 open: cur 2 not reached');
}

// Sheet menu: show whether the pupil prompts are on, and switch them on or off
function srlSwitch() {
  var ui = SpreadsheetApp.getUi(), on = srlOn_(), p = PropertiesService.getScriptProperties();
  var r = ui.alert('Self-regulation prompts for pupils: ' + (on ? 'ON' : 'OFF'),
    on ? 'The pupils see "My goal" and the other new prompts of the self-regulation plan. Switch them OFF? (Nothing is deleted.)'
       : 'Switch them ON for all signed-in pupils? Do this only after the data-protection officer has seen the updated DATA-PROTECTION.md.', ui.ButtonSet.YES_NO);
  if (r !== ui.Button.YES) return;
  p.setProperty('SRL_ON', on ? '0' : '1');
  ui.alert('Self-regulation prompts are now ' + (on ? 'OFF' : 'ON') + '.');
}

// ---------------------------------------------------------------- Monday summary e-mail (19 Oct 2026)
// Every Monday about 07:00 the teacher(s) in TEACHER_EMAILS get one short e-mail: activity of the last 7 days by class (with the
// 7 days before), classes with no activity, pupils who have not practised for 14+ days (numbers only: NO pupil names are e-mailed),
// homework that is open and overdue / due this week (numbers per assignment), puzzles, the number of often-missed questions without
// an explanation (explain.js), the backup and the health check (only what is not OK). Menu "English hub": set up / send now / stop.
// Needs the permission to send e-mail (a Google screen appears once when it is set up or sent the first time).
var SUMMARY_FN = 'weeklySummary';

function summaryData_() {
  var DAY = 86400000, now = Date.now(), w0 = now - 7 * DAY, p0 = w0 - 7 * DAY, q0 = now - 14 * DAY, year = schoolYear_(new Date());
  var ss = SpreadsheetApp.getActive(), roster = rosterRows_().filter(function (r) { return (r.year === year || !r.year) && !r.test; }), tst = testSet_();
  var classes = {}, order = [];
  roster.forEach(function (r) {
    var c = classes[r.cls]; if (!c) { c = classes[r.cls] = { cls: r.cls, pupils: 0, active: {}, n: 0, np: 0, last: 0, quiet: 0 }; order.push(r.cls); }
    c.pupils++;
  });
  var lastByEmail = {}, lastByName = {};
  var sh = ss.getSheetByName(SHEET);
  if (sh && sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, 12).getValues().forEach(function (r) {
    if (!(r[0] instanceof Date) || String(r[10]) !== year || isTest_(tst, r[1], r[2], r[3])) return;
    var t = r[0].getTime(), email = String(r[1]).toLowerCase(), nk = nameKey_(r[2] + ' ' + r[3]), c = classes[String(r[11])];
    if (t > (lastByEmail[email] || 0)) lastByEmail[email] = t;
    if (t > (lastByName[nk] || 0)) lastByName[nk] = t;
    if (!c) return;
    if (t > c.last) c.last = t;
    if (t >= w0) { c.n++; c.active[email] = 1; } else if (t >= p0) c.np++;
  });
  roster.forEach(function (r) {                                   // pupils with nothing for 14+ days (or never)
    var t = Math.max(r.email ? (lastByEmail[r.email] || 0) : 0, r.name ? (lastByName[r.name] || 0) : 0);
    if (t < q0) classes[r.cls].quiet++;
  });
  var puzzles = 0, ps = ss.getSheetByName(PSHEET);
  if (ps && ps.getLastRow() > 1) ps.getRange(2, 1, ps.getLastRow() - 1, 11).getValues().forEach(function (r) { if (r[0] instanceof Date && r[0].getTime() >= w0 && String(r[10]) === year) puzzles++; });
  // homework: open assignments that are overdue (up to 21 days) or due in the next 7 days
  var hw = [], results = hwResults_();
  hwAll_().filter(function (a) { return a.year === year; }).forEach(function (a) {
    var people = roster.filter(function (r) { return r.cls === a.cls && (!a.keys.length || a.keys.indexOf(r.name) >= 0); }), open = 0;
    people.forEach(function (p) { if (!hwProgress_(a, results, p.email, p.name ? [p.name] : []).done) open++; });
    var overdue = a.dueEnd > 0 && now > a.dueEnd;
    if (!open || !people.length) return;
    if (overdue && now - a.dueEnd > 21 * DAY) return;
    if (!overdue && a.dueEnd - now > 7 * DAY) return;
    hw.push({ cls: a.cls, unit: [a.unit, a.topic].filter(String).join(' · '), due: a.due, overdue: overdue, open: open, total: people.length });
  });
  // often-missed questions that still have no explanation (the same rule as the card on the Today page)
  var unexplained = null;
  try {
    var src = UrlFetchApp.fetch(SITE_BASE + 'exercises/explain.js?x=' + now, { muteHttpExceptions: true }).getContentText(), have = {}, m, re = /^\s*"((?:[^"\\]|\\.)*)"\s*:/gm;
    while ((m = re.exec(src))) have[m[1].replace(/\\"/g, '"')] = 1;
    var by = {};
    questionStats_().filter(function (a) { return a[0] === year && !/^(Quiz|Match)$/.test(a[4]); }).forEach(function (a) {
      var k = String(a[5]).trim().toLowerCase() + '||' + String(a[6]).trim().toLowerCase(), o = by[k] = by[k] || { k: k, n: 0, w: 0 };
      o.n += a[7]; o.w += a[8];
    });
    unexplained = Object.keys(by).filter(function (k) { var o = by[k]; return o.n >= 5 && o.w / o.n >= 0.4 && !have[k] && !have[k.split('||')[0]]; }).length;
  } catch (e) {}
  var health = null;
  try { health = healthRun_().filter(function (r) { return r[0] === 'warn' || r[0] === 'bad'; }); } catch (e2) { health = [['bad', 'The health check itself failed: ' + e2]]; }
  return { year: year, w0: w0, now: now, classes: order.sort(function (a, b) { return a.localeCompare(b, 'sl', { numeric: true }); }).map(function (c) { return classes[c]; }),
    puzzles: puzzles, hw: hw, unexplained: unexplained, health: health, backup: backupLast_(), backupOn: weeklyTrigger_().length > 0 };
}

function summaryHtml_(d) {
  var esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }, f = function (t) { return Utilities.formatDate(new Date(t), TZ, 'd. M.'); };
  var td = 'style="padding:3px 10px;border-bottom:1px solid #ddd"', tdn = 'style="padding:3px 10px;border-bottom:1px solid #ddd;text-align:right"';
  var h = '<div style="font:14px/1.5 Arial,sans-serif;color:#222;max-width:680px"><h2 style="margin:0 0 4px">NoisyClassRoom: the week ' + f(d.w0) + ' – ' + f(d.now) + '</h2>';
  var total = d.classes.reduce(function (s, c) { return s + c.n; }, 0), prev = d.classes.reduce(function (s, c) { return s + c.np; }, 0);
  h += '<p>' + total + ' finished activities in the last 7 days (the 7 days before: ' + prev + ')' + (d.puzzles ? ', and ' + d.puzzles + ' puzzles (counted separately)' : '') + '.</p>';
  h += '<table style="border-collapse:collapse;width:100%"><tr style="background:#f2efe9"><th ' + td + ' align="left">Class</th><th ' + tdn + '>Pupils active</th><th ' + tdn + '>Activities</th><th ' + tdn + '>Before</th><th ' + tdn + '>No practice 14+ days</th><th ' + td + ' align="left">Last activity</th></tr>';
  d.classes.forEach(function (c) {
    var act = Object.keys(c.active).length, quietRow = !c.n;
    h += '<tr' + (quietRow ? ' style="color:#b45309"' : '') + '><td ' + td + '><b>' + esc(c.cls) + '</b></td><td ' + tdn + '>' + act + ' / ' + c.pupils + '</td><td ' + tdn + '>' + c.n + '</td><td ' + tdn + '>' + c.np + '</td><td ' + tdn + '>' + c.quiet + '</td><td ' + td + '>' + (c.last ? f(c.last) : '–') + '</td></tr>';
  });
  h += '</table>';
  var silent = d.classes.filter(function (c) { return !c.n; }).map(function (c) { return c.cls; });
  if (silent.length) h += '<p style="color:#b45309">⚠ No activity at all in: ' + esc(silent.join(', ')) + '.</p>';
  h += '<h3 style="margin:16px 0 4px">Homework</h3>';
  if (!d.hw.length) h += '<p>Nothing open that is overdue or due in the next 7 days. 🎉</p>';
  else h += '<ul>' + d.hw.map(function (x) { return '<li>' + esc(x.cls) + ' · ' + esc(x.unit) + ' – ' + (x.overdue ? '<b style="color:#b91c1c">overdue</b> since ' : 'due ') + esc(x.due) + ': ' + x.open + ' of ' + x.total + ' pupils not finished</li>'; }).join('') + '</ul>';
  h += '<h3 style="margin:16px 0 4px">Other</h3><ul>';
  if (d.unexplained != null) h += '<li>Often-missed questions without a short explanation: <b>' + d.unexplained + '</b>' + (d.unexplained >= 20 ? ' – time to write the next batch (open the Results page, then ask Claude to "write more mistake explanations").' : '.') + '</li>';
  h += '<li>Backup: ' + (d.backupOn ? 'weekly backup is on' : '<b style="color:#b91c1c">weekly backup is OFF</b>') + (d.backup ? ', last copy ' + esc(d.backup) : ', no copy yet') + '.</li>';
  if (d.health && d.health.length) h += '<li>Health check: ' + d.health.map(function (r) { return (r[0] === 'bad' ? '❌ ' : '⚠️ ') + esc(r[1]); }).join('; ') + '</li>';
  else h += '<li>Health check: everything works ✅</li>';
  h += '</ul><p style="color:#777;font-size:12px">Pupil names are never sent by e-mail: open the Today and Results pages for details (' + SITE_BASE + 'today/). This e-mail is sent every Monday; switch it off in the Sheet menu English hub.</p></div>';
  return h;
}

function summaryRecipients_() {
  return String(PropertiesService.getScriptProperties().getProperty('TEACHER_EMAILS') || '').split(/[\s,;]+/).filter(function (e) { return /@/.test(e); });
}

function summarySend_() {
  var to = summaryRecipients_();
  if (!to.length) throw new Error('No teacher e-mail address (script property TEACHER_EMAILS).');
  var d = summaryData_();
  MailApp.sendEmail({ to: to.join(','), subject: 'NoisyClassRoom: weekly summary (' + Utilities.formatDate(new Date(d.w0), TZ, 'd. M.') + ' – ' + Utilities.formatDate(new Date(d.now), TZ, 'd. M.') + ')',
    htmlBody: summaryHtml_(d), name: 'NoisyClassRoom' });
  PropertiesService.getScriptProperties().setProperty('LAST_SUMMARY', String(Date.now()));
  return to.length;
}

function weeklySummary() {                                    // runs from the time trigger
  try { summarySend_(); PropertiesService.getScriptProperties().deleteProperty('LAST_SUMMARY_ERROR'); }
  catch (e) { PropertiesService.getScriptProperties().setProperty('LAST_SUMMARY_ERROR', Utilities.formatDate(new Date(), TZ, 'd. M. yyyy HH:mm') + ': ' + e); }
}

// a dry run: builds the e-mail and writes it to the execution log (nothing is sent)
function summaryLog() {
  var d = summaryData_();
  Logger.log('classes: ' + d.classes.map(function (c) { return c.cls + ' ' + Object.keys(c.active).length + '/' + c.pupils + ' act ' + c.n + ' prev ' + c.np + ' quiet ' + c.quiet; }).join(' | '));
  Logger.log('puzzles ' + d.puzzles + ' | homework ' + JSON.stringify(d.hw) + ' | unexplained ' + d.unexplained + ' | health issues ' + JSON.stringify(d.health) + ' | backup ' + d.backup);
  Logger.log('html length ' + summaryHtml_(d).length);
}

function summaryTrigger_() {
  return ScriptApp.getProjectTriggers().filter(function (t) { return t.getHandlerFunction() === SUMMARY_FN; });
}

function summaryNow() {
  var ui = SpreadsheetApp.getUi();
  try { var n = summarySend_(); ui.alert('Summary sent', 'The summary e-mail was sent to ' + n + ' address(es). Check your inbox (and spam folder).', ui.ButtonSet.OK); }
  catch (e) { ui.alert('The summary did not work', String(e), ui.ButtonSet.OK); }
}

function summarySetup() {
  var ui = SpreadsheetApp.getUi();
  if (summaryTrigger_().length) { ui.alert('The Monday summary is already on', 'An e-mail is sent every Monday at about 07:00. Use "Send the summary e-mail now" to see one.', ui.ButtonSet.OK); return; }
  ScriptApp.newTrigger(SUMMARY_FN).timeBased().onWeekDay(ScriptApp.WeekDay.MONDAY).atHour(7).create();
  try { var n = summarySend_(); ui.alert('The Monday summary is on', 'A first e-mail was sent now to ' + n + ' address(es). From now on one comes every Monday at about 07:00.', ui.ButtonSet.OK); }
  catch (e) { ui.alert('The Monday summary is on, but the first e-mail did not work', String(e), ui.ButtonSet.OK); }
}

function summaryStop() {
  var ui = SpreadsheetApp.getUi(), ts = summaryTrigger_();
  if (!ts.length) { ui.alert('The Monday summary is not on.'); return; }
  if (ui.alert('Switch the Monday summary e-mail off?', 'You can switch it on again later.', ui.ButtonSet.OK_CANCEL) !== ui.Button.OK) return;
  ts.forEach(function (t) { ScriptApp.deleteTrigger(t); });
  ui.alert('The Monday summary is off.');
}

// ---------------------------------------------------------------- menu

function onOpen() {
  var last = backupLast_();
  SpreadsheetApp.getUi().createMenu('English hub')
    .addItem('Set up analysis tabs', 'setupAnalysis')
    .addItem('Refresh classes from Roster', 'refreshClasses')
    .addItem('Set up the Roster category column (teacher / guest / other)', 'rosterCategorySetup')
    .addItem('Add accounts with results that are not in the Roster...', 'rosterAddUnlisted')
    .addItem('Start new school year (copy Roster)', 'startNewSchoolYear')
    .addItem('End of school year (guided)...', 'endOfYear')
    .addSeparator()
    .addItem('Move earlier school years to Archive...', 'archiveOldYears')
    .addItem('Remove duplicate results (save bug)...', 'removeDuplicateResults')
    .addItem('Delete old results...', 'deleteOldResults')
    .addItem('Delete results of pupils who left...', 'deleteLeavers')
    .addSeparator()
    .addItem('Restore board text from backup...', 'restoreBoardOriginal')
    .addSeparator()
    .addItem('Back up the Sheet to Drive now' + (last ? ' (last: ' + last + ')' : ''), 'backupNow')
    .addItem('Set up weekly backup', 'backupSetup')
    .addItem('Backup status', 'backupStatus')
    .addItem('Switch weekly backup off...', 'backupStop')
    .addSeparator()
    .addItem('Set up the Monday summary e-mail', 'summarySetup')
    .addItem('Send the summary e-mail now', 'summaryNow')
    .addItem('Switch the Monday summary off...', 'summaryStop')
    .addSeparator()
    .addItem('Self-regulation prompts for pupils: on / off...', 'srlSwitch')
    .addSeparator()
    .addItem('Development team: import the guide', 'rsGuideImport')
    .addSeparator()
    .addItem('Gradebook: delete a school year...', 'gbDeleteYear')
    .addItem('Gradebook: delete one pupil...', 'gbDeletePupil')
    .addSeparator()
    .addItem('Check that everything works', 'healthCheck')
    .addToUi();
}

// After you edit the Roster: put the right class on every result row (Results, Archive and Puzzles - the Puzzles tab has the same columns).
function refreshClasses() {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try { fillDerived_(resultsSheet_()); fillDerived_(archiveSheet_()); fillDerived_(puzzleSheet_()); } finally { lock.releaseLock(); }
  SpreadsheetApp.getActive().toast('Classes updated from the Roster.', 'English hub', 5);
}

// Keeps "Results" short: moves every result that is not from the current school year to the hidden
// "Archive" tab. Nothing is deleted, and the analysis tabs still count the archived results.
function archiveOldYears() {
  var ui = SpreadsheetApp.getUi();
  var cur = schoolYear_(new Date());
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  var moved = 0;
  try {
    var sh = resultsSheet_(), n = sh.getLastRow() - 1;
    if (n < 1) { ui.alert('There are no results yet.'); return; }
    var range = sh.getRange(2, 1, n, NCOLS), values = range.getValues(), keep = [], move = [];
    values.forEach(function (r) {
      var y = String(r[10]).trim();
      (y && y !== cur ? move : keep).push(r);
    });
    if (!move.length) { ui.alert('Nothing to move: all ' + n + ' results are from ' + cur + '.'); return; }
    var ok = ui.alert('Move ' + move.length + ' results to the Archive?',
      'They are from earlier school years. The ' + keep.length + ' results from ' + cur + ' stay on the Results tab. ' +
      'Nothing is deleted; the analysis tabs still include the archive. The Archive tab is hidden (right-click the tabs > Show hidden sheets).',
      ui.ButtonSet.YES_NO);
    if (ok !== ui.Button.YES) return;
    var arc = archiveSheet_(), start = Math.max(arc.getLastRow(), 1) + 1, need = start + move.length - 1;
    if (need > arc.getMaxRows()) arc.insertRowsAfter(arc.getMaxRows(), need - arc.getMaxRows());
    arc.getRange(start, 1, move.length, NCOLS).setValues(move);
    range.clearContent();
    if (keep.length) sh.getRange(2, 1, keep.length, NCOLS).setValues(keep);
    moved = move.length;
  } finally { lock.releaseLock(); }
  ui.alert('Done. ' + moved + ' results moved to the Archive.');
}

// On 2 Oct 2026 the first collector version failed after saving every result (a typo in releasing the lock),
// so the pupils' pages sent each result up to three times. This finds those extra copies among the results
// saved before DEDUPE_BEFORE: for every group of identical results (same pupil, topic, activity, score) it keeps
// one result per three copies (the earliest ones) and moves the rest to the hidden tab "Duplicates". Nothing is deleted.
var DEDUPE_BEFORE = '2026-10-02T23:59:00+02:00';
function removeDuplicateResults() { dedupe_(''); }

// only = '' for all pupils (or an e-mail prefix, used for testing); auto = no dialogs, no questions (testing)
function dedupe_(only, auto) {
  var ui = auto ? null : SpreadsheetApp.getUi(), ss = SpreadsheetApp.getActive();
  var say = function (m) { if (ui) ui.alert(m); else Logger.log(m); };
  var before = new Date(DEDUPE_BEFORE);
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  var moved = 0;
  try {
    var sh = resultsSheet_(), n = sh.getLastRow() - 1;
    if (n < 1) { say('There are no results yet.'); return; }
    var values = sh.getRange(2, 1, n, NCOLS).getValues(), groups = {};
    values.forEach(function (r, i) {                     // newest first
      if (!(r[0] instanceof Date) || r[0] >= before || r[NCOLS - 1]) return;
      if (only && String(r[1]).indexOf(only) !== 0) return;   // rows with a result id are never copies
      var k = [r[1], r[4], r[5], r[6], r[7], r[8]].join('|');
      (groups[k] = groups[k] || []).push(i);
    });
    var drop = {}, count = 0;
    Object.keys(groups).forEach(function (k) {
      var idx = groups[k], keep = Math.ceil(idx.length / 3);
      idx.slice(0, idx.length - keep).forEach(function (i) { drop[i] = true; count++; });   // the newest copies
    });
    if (!count) { say('No duplicate results found.'); return; }
    var ok = !ui ? 'auto' : ui.alert('Move ' + count + ' duplicate results to the hidden "Duplicates" tab?',
      'The ' + (n - count) + ' other results stay on the Results tab. Identical results of the same pupil are counted in threes ' +
      '(one real result = up to three copies); results saved after ' + Utilities.formatDate(before, TZ, 'dd.MM.yyyy HH:mm') +
      ' are not touched. Nothing is deleted: the copies can be found on the hidden tab.', ui && ui.ButtonSet.YES_NO);
    if (ui && ok !== ui.Button.YES) return;
    var dup = ss.getSheetByName('Duplicates') || ss.insertSheet('Duplicates');
    if (dup.getLastRow() === 0) { dup.appendRow(HEADER); dup.setFrozenRows(1); dup.getRange('K:L').setNumberFormat('@'); }
    var gone = [], keepRows = [];
    values.forEach(function (r, i) { (drop[i] ? gone : keepRows).push(r); });
    var start = dup.getLastRow() + 1;
    if (start + gone.length - 1 > dup.getMaxRows()) dup.insertRowsAfter(dup.getMaxRows(), start + gone.length - dup.getMaxRows());
    dup.getRange(start, 1, gone.length, NCOLS).setValues(gone);
    sh.getRange(2, 1, n, NCOLS).clearContent();
    sh.getRange(2, 1, keepRows.length, NCOLS).setValues(keepRows);
    if (!dup.isSheetHidden()) {
      if (ss.getActiveSheet().getName() === 'Duplicates') ss.setActiveSheet(sh);
      dup.hideSheet();
    }
    moved = gone.length;
  } finally { lock.releaseLock(); }
  say('Done. ' + moved + ' duplicate results moved to the hidden tab "Duplicates".');
}
// ---------------------------------------------------------------- pupils who left the school
// A pupil has "left" when the last school year the Roster lists them in has ended (31 August) and that was more
// than N years ago. Pupils without a school year in the Roster (= every year) and accounts that are not in the Roster
// at all (teachers, anyone missed) are never counted as leavers. The Roster itself is never changed.

function schoolYearEnd_(y) {
  var m = /^(\d{4})-\d{2}$/.exec(String(y).trim());
  return m ? new Date(Number(m[1]) + 1, 7, 31, 23, 59, 59) : null;
}

// when each pupil's last Roster year ended (ms; Infinity = no end), by e-mail and by name
function leaverMaps_() {
  var sh = SpreadsheetApp.getActive().getSheetByName(ROSTER), byEmail = {}, byName = {};
  if (!sh || sh.getLastRow() < 2) return { byEmail: byEmail, byName: byName };
  sh.getRange(2, 1, sh.getLastRow() - 1, 4).getValues().forEach(function (r) {
    var email = String(r[0]).trim().toLowerCase(), key = nameKey_(r[3]);
    if (!email && !key) return;
    var end = schoolYearEnd_(r[1]), t = end ? end.getTime() : Infinity;
    if (email) byEmail[email] = Math.max(byEmail[email] || 0, t);
    if (key) byName[key] = Math.max(byName[key] || 0, t);
  });
  return { byEmail: byEmail, byName: byName };
}

// the plan: which rows of Results / Archive / Duplicates belong to pupils who left more than `years` years ago
function findLeavers_(years) {
  var ss = SpreadsheetApp.getActive(), maps = leaverMaps_(), cutoff = new Date();
  cutoff.setFullYear(cutoff.getFullYear() - years);
  var plan = { cutoff: cutoff, parts: [], pupils: {}, rows: 0, ids: {} };
  [SHEET, ARCHIVE, 'Duplicates', PSHEET].forEach(function (n) {
    var sh = ss.getSheetByName(n);
    if (!sh || sh.getLastRow() < 2) return;
    var cnt = sh.getLastRow() - 1, values = sh.getRange(2, 1, cnt, NCOLS).getValues(), keep = [], gone = 0;
    values.forEach(function (r) {
      if (!r[1]) { keep.push(r); return; }
      var a = maps.byEmail[String(r[1]).trim().toLowerCase()], b = maps.byName[nameKey_(r[2] + ' ' + r[3])];
      var left = (a == null && b == null) ? null : Math.max(a || 0, b || 0);
      if (left !== null && left < cutoff.getTime()) {
        gone++; plan.rows++;
        if (r[NCOLS - 1]) plan.ids[r[NCOLS - 1]] = 1;
        var k = String(r[1]).toLowerCase(), p = plan.pupils[k] = plan.pupils[k] || { name: r[3] + ' ' + r[2], left: left, n: 0 };
        p.n++;
      } else keep.push(r);
    });
    plan.parts.push({ sh: sh, n: cnt, keep: keep, gone: gone });
  });
  // Homework tab: the names of chosen pupils who left are removed; an assignment given only to leavers is deleted
  // (it is never left with an empty list, because an empty list means the whole class)
  plan.hw = null; plan.hwNames = 0; plan.hwRows = 0; plan.hwPupils = {};
  var hs = ss.getSheetByName(HWSHEET);
  if (hs && hs.getLastRow() > 1) {
    var hn = hs.getLastRow() - 1, hv = hs.getRange(2, 1, hn, HWHEADER.length).getValues(), hkeep = [], changed = false;
    hv.forEach(function (r) {
      var names = String(r[11]).split(';').map(function (s) { return s.trim(); }).filter(String);
      var stay = names.filter(function (nm) { var b = maps.byName[nameKey_(nm)]; return !(b != null && b < cutoff.getTime()); });
      var gone = names.length - stay.length;
      if (!gone) { hkeep.push(r); return; }
      changed = true; plan.hwNames += gone;
      names.forEach(function (nm) { if (stay.indexOf(nm) < 0) plan.hwPupils[nm] = 1; });
      if (!stay.length) { plan.hwRows++; return; }
      r[11] = stay.join('; '); hkeep.push(r);
    });
    if (changed) plan.hw = { sh: hs, n: hn, keep: hkeep };
  }
  // tabs of the self-regulation plan with another layout that hold pupil e-mails: [tab, number of columns, column of the e-mail]
  plan.extra = []; plan.extraRows = 0;
  [[GSHEET, GHEADER.length, 2], [CSHEET, CHEADER.length, 2]].forEach(function (x) {
    var sh = ss.getSheetByName(x[0]); if (!sh || sh.getLastRow() < 2) return;
    var cnt = sh.getLastRow() - 1, vals = sh.getRange(2, 1, cnt, x[1]).getValues(), keep = [], gone = 0;
    vals.forEach(function (r) {
      var a = maps.byEmail[String(r[x[2]]).trim().toLowerCase()];
      if (a != null && a < cutoff.getTime()) { gone++; plan.extraRows++; } else keep.push(r);
    });
    if (gone) plan.extra.push({ sh: sh, n: cnt, width: x[1], keep: keep });
  });
  return plan;
}

function deleteLeavers() { deleteLeavers_(null, false); }

// years = null: ask. auto = true: no dialogs, delete at once (testing only)
function deleteLeavers_(years, auto) {
  var ui = auto ? null : SpreadsheetApp.getUi();
  var say = function (m) { if (ui) ui.alert(m); else Logger.log(m); };
  if (years == null) {
    var ans = ui.prompt('Delete results of pupils who left',
      'Delete the results of pupils who left the school more than how many years ago?\n(whole number from 0 to 20; leave empty for 2)\n' +
      'A pupil has left when the last school year in the Roster has ended. Pupils who are not in the Roster are never deleted.', ui.ButtonSet.OK_CANCEL);
    if (ans.getSelectedButton() !== ui.Button.OK) return;
    var txt = String(ans.getResponseText()).trim();
    years = txt === '' ? 2 : parseInt(txt, 10);
    if (!(years >= 0 && years <= 20) || String(years) !== (txt === '' ? '2' : txt)) { ui.alert('Please enter a whole number between 0 and 20.'); return; }
  }
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  var total = 0, count = 0, hwDone = 0;
  try {
    var plan = findLeavers_(years);
    if (!plan.rows && !plan.hwNames && !plan.extraRows) { say('Nobody left the school more than ' + years + ' year(s) ago (before ' + Utilities.formatDate(plan.cutoff, TZ, 'dd.MM.yyyy') + '), so there is nothing to delete.'); return; }
    var list = Object.keys(plan.pupils).map(function (k) { return plan.pupils[k]; }).sort(function (a, b) { return a.name.localeCompare(b.name, 'sl'); });
    if (ui) {
      var names = list.slice(0, 25).map(function (p) { return p.name + ' (' + p.n + ' results, last year at school ' + schoolYear_(new Date(p.left - 86400000 * 30)) + ')'; }).join('\n');
      var ok = ui.alert('Delete ' + plan.rows + ' results of ' + list.length + ' pupils who left before ' + Utilities.formatDate(plan.cutoff, TZ, 'dd.MM.yyyy') + '?',
        names + (list.length > 25 ? '\n... and ' + (list.length - 25) + ' more' : '') +
        '\n\nThis also removes their rows from the Archive and the hidden Duplicates tab and the question details linked to them. ' +
        (plan.hwNames ? 'Homework: ' + plan.hwNames + ' name(s) of these pupils (' + Object.keys(plan.hwPupils).slice(0, 15).join(', ') + ') are removed from the hidden Homework tab' + (plan.hwRows ? '; ' + plan.hwRows + ' assignment(s) given only to pupils who left are deleted' : '') + '. ' : '') +
        'The Roster is not changed. This cannot be undone here (only via File > Version history).', ui.ButtonSet.YES_NO);
      if (ok !== ui.Button.YES) return;
    }
    plan.parts.forEach(function (p) {
      if (!p.gone) return;
      p.sh.getRange(2, 1, p.n, NCOLS).clearContent();
      if (p.keep.length) p.sh.getRange(2, 1, p.keep.length, NCOLS).setValues(p.keep);
    });
    var q = SpreadsheetApp.getActive().getSheetByName(QSHEET);
    if (q && q.getLastRow() > 1 && Object.keys(plan.ids).length) {
      var qn = q.getLastRow() - 1, qv = q.getRange(2, 1, qn, QHEADER.length).getValues();
      var qkeep = qv.filter(function (r) { return !plan.ids[r[1]]; });
      if (qkeep.length < qn) {
        q.getRange(2, 1, qn, QHEADER.length).clearContent();
        if (qkeep.length) q.getRange(2, 1, qkeep.length, QHEADER.length).setValues(qkeep);
      }
    }
    var rf = SpreadsheetApp.getActive().getSheetByName(RSHEET);      // Reflections: linked to results by the result id only
    if (rf && rf.getLastRow() > 1 && Object.keys(plan.ids).length) {
      var rn = rf.getLastRow() - 1, rv = rf.getRange(2, 1, rn, RHEADER.length).getValues(), rkeep = rv.filter(function (r) { return !plan.ids[String(r[2])]; });
      if (rkeep.length < rn) {
        rf.getRange(2, 1, rn, RHEADER.length).clearContent();
        if (rkeep.length) rf.getRange(2, 1, rkeep.length, RHEADER.length).setValues(rkeep);
      }
    }
    (plan.extra || []).forEach(function (x) {                     // Goals (and later the other self-regulation tabs): the rows of the pupils who left
      x.sh.getRange(2, 1, x.n, x.width).clearContent();
      if (x.keep.length) x.sh.getRange(2, 1, x.keep.length, x.width).setValues(x.keep);
    });
    if (plan.hw) {
      plan.hw.sh.getRange(2, 1, plan.hw.n, HWHEADER.length).clearContent();
      if (plan.hw.keep.length) plan.hw.sh.getRange(2, 1, plan.hw.keep.length, HWHEADER.length).setValues(plan.hw.keep);
    }
    total = plan.rows; count = list.length; hwDone = plan.hwNames;
  } finally { lock.releaseLock(); }
  if (total || hwDone) say('Done. Deleted ' + total + ' results of ' + count + ' pupils' + (hwDone ? ' and removed ' + hwDone + ' name(s) from the Homework tab' : '') + '.');
}
// Removes results older than N years (whole school years are the sensible choice: 1, 2, 3...),
// from Results and Archive. Always asks for confirmation first.
function deleteOldResults() {
  var ui = SpreadsheetApp.getUi();
  var ans = ui.prompt('Delete old results',
    'Delete all results older than how many years? (whole number, e.g. 3)', ui.ButtonSet.OK_CANCEL);
  if (ans.getSelectedButton() !== ui.Button.OK) return;
  var years = parseInt(ans.getResponseText(), 10);
  if (!(years >= 1 && years <= 20)) { ui.alert('Please enter a whole number between 1 and 20.'); return; }

  var cutoff = new Date(); cutoff.setFullYear(cutoff.getFullYear() - years);
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  var gone = 0;
  try {
    var parts = [resultsSheet_(), archiveSheet_()].map(function (sh) {
      var n = sh.getLastRow() - 1;
      if (n < 1) return { sh: sh, n: 0, keep: [] };
      var values = sh.getRange(2, 1, n, NCOLS).getValues();
      return { sh: sh, n: n, keep: values.filter(function (r) { return !(r[0] instanceof Date) || r[0] >= cutoff; }) };
    });
    var total = 0;
    parts.forEach(function (p) { total += p.n; gone += p.n - p.keep.length; });
    if (!total) { ui.alert('There are no results yet.'); return; }
    if (!gone) { ui.alert('Nothing is older than ' + years + ' year(s).'); return; }
    var ok = ui.alert('Delete ' + gone + ' of ' + total + ' results older than ' +
      Utilities.formatDate(cutoff, TZ, 'dd.MM.yyyy') + '?', 'This cannot be undone here (only via File > Version history).',
      ui.ButtonSet.YES_NO);
    if (ok !== ui.Button.YES) { gone = 0; return; }
    parts.forEach(function (p) {
      if (p.n === p.keep.length) return;
      p.sh.getRange(2, 1, p.n, NCOLS).clearContent();
      if (p.keep.length) p.sh.getRange(2, 1, p.keep.length, NCOLS).setValues(p.keep);
    });
  } finally { lock.releaseLock(); }
  if (gone) ui.alert('Done. Deleted ' + gone + ' results.');
}
// September: copies the newest school year of the Roster to the next one, moving every class up a grade
// (7.A -> 8.A). Pupils who finished the 9th grade are not copied. Existing rows are never changed.
function startNewSchoolYear() {
  var ui = SpreadsheetApp.getUi();
  var sh = rosterSheet_();
  var data = sh.getRange(2, 1, sh.getMaxRows() - 1, 4).getValues();
  var last = -1, src = '';
  data.forEach(function (r, i) {
    if (r[0] !== '' || r[1] !== '' || r[2] !== '' || r[3] !== '') last = i;
    var y = String(r[1]).trim();
    if (/^\d{4}-\d{2}$/.test(y) && y > src) src = y;
  });
  if (!src) { ui.alert('The Roster has no rows with a school year like 2026-27.'); return; }
  var start = Number(src.slice(0, 4)), next = (start + 1) + '-' + String(start + 2).slice(2);
  if (data.some(function (r) { return String(r[1]).trim() === next; })) {
    ui.alert('The Roster already has rows for ' + next + '. Nothing was copied.');
    return;
  }

  var out = [], finished = 0, check = [];
  data.forEach(function (r) {
    if (String(r[1]).trim() !== src) return;
    var m = /^\s*(\d+)(.*)$/.exec(String(r[2]));
    if (!m) { out.push([r[0], next, r[2], r[3]]); check.push(out.length - 1); return; }   // class not like "7.A": copy, mark
    var grade = Number(m[1]) + 1;
    if (grade > 9) { finished++; return; }
    out.push([r[0], next, grade + m[2], r[3]]);
  });
  if (!out.length) { ui.alert('There is nobody to copy from ' + src + '.'); return; }

  var ok = ui.alert('Start school year ' + next,
    'Copy ' + out.length + ' pupils from ' + src + ' to ' + next + ', each one class up (7.A becomes 8.A)?\n' +
    finished + ' pupils finished the 9th grade and are not copied.', ui.ButtonSet.YES_NO);
  if (ok !== ui.Button.YES) return;

  var first = last + 3;                                 // first empty sheet row below the data
  var need = first + out.length - 1;
  if (need > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), need - sh.getMaxRows());
  sh.getRange(first, 1, out.length, 4).setNumberFormat('@').setValues(out);
  check.forEach(function (i) { sh.getRange(first + i, 3).setBackground('#fff2b3'); });

  ui.alert('Done: ' + out.length + ' pupils copied to ' + next + '.',
    'Now:\n1. Add the new pupils (usually the new 6th grade) and remove pupils who left the school.\n' +
    '2. Pupils who repeat a year: change their class in the ' + next + ' rows.\n' +
    (check.length ? '3. Yellow classes could not be moved up automatically: please fix them.\n' : '') +
    'Last: menu English hub > Refresh classes from Roster.', ui.ButtonSet.OK);
}

// ---------------------------------------------------------------- end of school year (guided)
// One menu item that knows which step comes next. Two stages, because the Roster has to be edited by hand in between:
//   stage 1 "prepare" (June-August, or any time before 1 September): backup, copy the Roster one grade up (startNewSchoolYear),
//           then you add the new 6th graders, remove pupils who left, fix repeaters;
//   stage 2 "finish" (on or after 1 September, when results of the new school year have a new year): backup, refresh the classes,
//           move last year's results to the Archive, offer the leavers cleanup, old homework and last year's "where we stopped"
//           bookmarks, then the health check. Every step that deletes something asks first.
function rosterNewestYear_() {
  var ro = SpreadsheetApp.getActive().getSheetByName(ROSTER), newest = '';
  if (ro && ro.getLastRow() > 1) ro.getRange(2, 2, ro.getLastRow() - 1, 1).getValues().forEach(function (r) {
    var y = String(r[0]).trim(); if (/^\d{4}-\d{2}$/.test(y) && y > newest) newest = y;
  });
  return newest;
}

// which step comes next: noroster | ready (Roster of the next year exists, wait for 1 September) | running (nothing from earlier years) |
// prepare (the new year has started but the Roster was not copied yet) | finish (new year, old results still on Results)
function endOfYearState_() {
  var cur = schoolYear_(new Date()), newest = rosterNewestYear_(), rs = SpreadsheetApp.getActive().getSheetByName(SHEET), old = 0, stage;
  if (rs && rs.getLastRow() > 1) rs.getRange(2, 11, rs.getLastRow() - 1, 1).getValues().forEach(function (r) { var y = String(r[0]).trim(); if (y && y !== cur) old++; });
  stage = !newest ? 'noroster' : newest > cur ? 'ready' : newest < cur ? 'prepare' : old === 0 ? 'running' : 'finish';
  return { cur: cur, newest: newest, old: old, stage: stage };
}

// for testing (Extensions > Apps Script > run endOfYearLog): shows which step would come next and what step 2 would offer; changes nothing
function endOfYearLog() {
  var s = endOfYearState_(), ss = SpreadsheetApp.getActive(), hs = ss.getSheetByName(HWSHEET), ms = ss.getSheetByName(MARKSSHEET), hw = 0, stops = 0;
  if (hs && hs.getLastRow() > 1) hs.getRange(2, 13, hs.getLastRow() - 1, 1).getValues().forEach(function (r) { var y = String(r[0]).trim(); if (y && y !== s.cur) hw++; });
  if (ms && ms.getLastRow() > 1) ms.getRange(2, 1, ms.getLastRow() - 1, 1).getValues().forEach(function (r) { if (String(r[0]) === 'stop') stops++; });
  Logger.log(JSON.stringify(s) + ' | homework of earlier years: ' + hw + ' | "where we stopped" bookmarks: ' + stops);
}

function endOfYear() {
  var ui = SpreadsheetApp.getUi(), s = endOfYearState_();
  if (s.stage === 'noroster') { ui.alert('The Roster has no rows with a school year like 2026-27, so there is nothing to carry over. Fill in the Roster first.'); return; }
  if (s.stage === 'ready') {
    ui.alert('The Roster for ' + s.newest + ' is ready', 'Check it (new 6th graders, pupils who left, pupils who repeat a year).\n\nOn or after 1 September choose "End of school year (guided)..." again to finish: it updates the classes, moves last year\'s results to the Archive and tidies up.', ui.ButtonSet.OK);
    return;
  }
  if (s.stage === 'running') {
    if (ui.alert('End of school year', 'School year ' + s.cur + ' is running and there are no results from earlier years.\n\nPrepare the next school year now (backup, then copy the Roster one grade up)?', ui.ButtonSet.YES_NO) !== ui.Button.YES) return;
    endOfYearPrepare_(ui, s.newest); return;
  }
  if (s.stage === 'prepare') { endOfYearPrepare_(ui, s.newest); return; }         // the new year has started but the Roster was not copied yet
  endOfYearFinish_(ui, s.cur, s.old);
}

function endOfYearBackup_(ui) {
  try { var r = doBackup_(); SpreadsheetApp.getActive().toast('Backup done: ' + r.name, 'English hub', 6); return true; }
  catch (e) { return ui.alert('The backup did not work', String(e) + '\n\nContinue WITHOUT a backup?', ui.ButtonSet.YES_NO) === ui.Button.YES; }
}

function endOfYearPrepare_(ui, before) {
  if (!endOfYearBackup_(ui)) return;
  startNewSchoolYear();                                                          // shows its own questions
  var after = rosterNewestYear_();
  if (after === before) return;                                                  // cancelled or nothing copied
  ui.alert('Step 1 of 2 is done: the Roster for ' + after + ' exists',
    'Now edit it by hand:\n- add the new pupils (the new 6th grade),\n- remove pupils who left the school,\n- change the class of pupils who repeat a year,\n- fix yellow classes.\n\n' +
    'On or after 1 September choose "End of school year (guided)..." again for step 2.', ui.ButtonSet.OK);
}

function endOfYearFinish_(ui, cur, old) {
  var ss = SpreadsheetApp.getActive();
  if (ui.alert('End of school year - step 2 of 2', 'A new school year (' + cur + ') has started: ' + old + ' results from earlier years are still on the Results tab.\n\n' +
    'This will, one after the other (each deleting step asks first):\n1. make a backup copy,\n2. put the right class on every result (Refresh classes from Roster),\n3. move last year\'s results to the Archive,\n4. offer to delete results of pupils who left more than 2 years ago,\n5. offer to delete homework of earlier years,\n6. offer to clear last year\'s "where we stopped" bookmarks on the Board,\n7. run the health check.\n\nContinue?', ui.ButtonSet.YES_NO) !== ui.Button.YES) return;
  if (!endOfYearBackup_(ui)) return;
  refreshClasses();
  archiveOldYears();                                                             // asks before it moves anything
  if (ui.alert('Pupils who left', 'Delete the results of pupils who left the school more than 2 years ago (retention rule)?\nYou will see the names and numbers first and can still say no.', ui.ButtonSet.YES_NO) === ui.Button.YES) deleteLeavers();
  // homework of earlier years: assignments with pupil names, no longer shown anywhere
  var hs = ss.getSheetByName(HWSHEET);
  if (hs && hs.getLastRow() > 1) {
    var hv = hs.getRange(2, 1, hs.getLastRow() - 1, HWHEADER.length).getValues(), keep = hv.filter(function (r) { var y = String(r[12]).trim(); return !y || y === cur; }), gone = hv.length - keep.length;
    if (gone && ui.alert('Homework of earlier years', gone + ' homework assignment(s) from earlier school years are still stored (with the names of chosen pupils). Pupils and you no longer see them.\n\nDelete them now? (Results are not affected.)', ui.ButtonSet.YES_NO) === ui.Button.YES) {
      var lock = LockService.getScriptLock(); lock.waitLock(20000);
      try {
        hs.getRange(2, 1, hv.length, HWHEADER.length).clearContent();
        if (keep.length) hs.getRange(2, 1, keep.length, HWHEADER.length).setValues(keep);
      } finally { lock.releaseLock(); }
    }
  }
  // "where we stopped" bookmarks refer to last year's classes
  var ms = ss.getSheetByName(MARKSSHEET);
  if (ms && ms.getLastRow() > 1) {
    var mv = ms.getRange(2, 1, ms.getLastRow() - 1, 1).getValues(), stops = mv.filter(function (r) { return String(r[0]) === 'stop'; }).length;
    if (stops && ui.alert('Board bookmarks', stops + ' "where we stopped" bookmark(s) on the Board belong to last year\'s classes (the classes moved up a grade).\n\nClear them? (Pinned exercises stay.)', ui.ButtonSet.YES_NO) === ui.Button.YES) {
      var lock2 = LockService.getScriptLock(); lock2.waitLock(20000);
      try { for (var i = mv.length - 1; i >= 0; i--) if (String(mv[i][0]) === 'stop') ms.deleteRow(i + 2); } finally { lock2.releaseLock(); }
    }
  }
  ui.alert('The school year is set up', 'The health check follows. Pupils do not need to do anything: they sign in as before and see their new class (from the Roster).\n\nStill to do by hand if needed: the TEACHER_EMAILS setting when teachers change.', ui.ButtonSet.OK);
  healthCheck();
}

// ---------------------------------------------------------------- analysis tabs

/**
 * Builds the Roster tab (only if missing) and the live overview tabs from "Results" + "Archive".
 * Safe to run again: the overview tabs are rebuilt, the Roster is never touched.
 * Each overview tab has four selectors in row 1: school year, class (from the Roster), coursebook, level.
 * Columns of the data (for the Col numbers below): 1 Time, 2 Email, 3 First, 4 Last, 5 Book id, 6 Topic,
 * 7 Activity, 8 Score, 9 Total, 10 Percent, 11 School year, 12 Class, 13 Book, 14 Unit, 15 Level (number),
 * 16 Unit title, 17 Level name, 18 Hard (1/0).
 */
function setupAnalysis() {
  resultsSheet_();
  archiveSheet_();
  rosterSheet_();
  var DATA = '{' + SHEET + '!$A$1:$S;' + ARCHIVE + '!$A$2:$S}';
  // WHERE part, driven by the selectors in B1 (school year), D1 (class), F1 (coursebook), H1 (level)
  var where = '"where Col2 is not null"' +
    '&IF($B$1="All",""," and Col11 = \'"&$B$1&"\'")' +
    '&IF($D$1="All",""," and Col12 = \'"&$D$1&"\'")' +
    '&IF($F$1="All",""," and Col5 = \'"&$F$1&"\'")' +
    '&IF($H$1="All",""," and Col17 = \'"&$H$1&"\'")&" ';
  var Q = function (select, rest) { return '=IFERROR(QUERY(' + DATA + ',"select ' + select + ' ' + where.slice(1) + rest + '",1),"No results yet")'; };
  var pupil = "Col4 'Last name', Col3 'First name', Col12 'Class'";

  // 0) teacher summary: one row per pupil, one column per unit (book included), best result in each cell
  build_('Summary', 'Best result of each pupil in each unit (best of all activities and attempts). Columns are sorted by book and unit; use the Book selector to see one book. Red = below 60 %, green = 90 % or more, empty = not practised yet.',
    Q('Col4,Col3,Col12,max(Col10)', "group by Col4,Col3,Col12 pivot Col16 order by Col4,Col3 label " + pupil), {}, 0);
  finishSummary_();

  // 1) one row per student and school year: how much (attempts, questions) and how hard (average level, hard tests)
  build_('Students', 'Every student and school year: Attempts = finished activities, Questions = questions answered, Average = average result, Avg difficulty = average level (1 easy, 2 medium, 3 hard), Hard tests = finished "Unit test 2". Red = average below 60 %.',
    Q('Col2,Col3,Col4,Col11,Col12,count(Col10),sum(Col9),avg(Col10),avg(Col15),sum(Col18),max(Col1)',
      "group by Col2,Col3,Col4,Col11,Col12 order by Col4,Col3,Col11 label Col2 'Email', Col3 'First name', Col4 'Last name', Col11 'School year', Col12 'Class', count(Col10) 'Attempts', sum(Col9) 'Questions', avg(Col10) 'Average', avg(Col15) 'Avg difficulty (1-3)', sum(Col18) 'Hard tests', max(Col1) 'Last practised'"),
    { 6: '0', 7: '0', 8: '0%', 9: '0.0', 10: '0', 11: 'dd.mm.yyyy hh:mm' }, 8);

  // 2) difficulty: how many activities of each level, and how well (two blocks side by side)
  build_('Difficulty', 'Left: how many activities each pupil finished at each level (1 Easy = Match and Quiz, 2 Medium = Fill the gap and Unit test, 3 Hard = Unit test 2). Right: the average result at each level.',
    Q('Col4,Col3,Col12,count(Col10)', "group by Col4,Col3,Col12 pivot Col17 order by Col4,Col3 label " + pupil), { 4: '0', 5: '0', 6: '0' }, 0);
  blockOf_('Difficulty', 'H3', Q('Col4,Col3,Col12,avg(Col10)', "group by Col4,Col3,Col12 pivot Col17 order by Col4,Col3 label " + pupil), 11, 3);

  // 3) by book: pupils may practise units from books of other grades
  build_('By book', 'Left: number of finished activities per pupil and coursebook. Right: the average result in each book.',
    Q('Col4,Col3,Col12,count(Col10)', "group by Col4,Col3,Col12 pivot Col13 order by Col4,Col3 label " + pupil), {}, 0);
  blockOf_('By book', 'N3', Q('Col4,Col3,Col12,avg(Col10)', "group by Col4,Col3,Col12 pivot Col13 order by Col4,Col3 label " + pupil), 17, 8);
  numberFormat_('By book', 4, 8, '0');

  // 4) best score per student, unit and activity
  build_('Best scores', 'Best result of each student in each unit and activity.',
    Q('Col2,Col3,Col4,Col11,Col12,Col16,Col7,max(Col10),count(Col10)',
      "group by Col2,Col3,Col4,Col11,Col12,Col16,Col7 order by Col4,Col3,Col11,Col16,Col7 label Col2 'Email', Col3 'First name', Col4 'Last name', Col11 'School year', Col12 'Class', Col16 'Unit', Col7 'Activity', max(Col10) 'Best', count(Col10) 'Attempts'"),
    { 8: '0%', 9: '0' }, 8);

  // 5) units / activities - where the class struggles
  build_('Topics', 'Which units and activities are hard: a low average = needs more practice.',
    Q('Col16,Col7,count(Col10),sum(Col9),avg(Col10)',
      "group by Col16,Col7 order by Col16,Col7 label Col16 'Unit', Col7 'Activity', count(Col10) 'Attempts', sum(Col9) 'Questions', avg(Col10) 'Average'"),
    { 3: '0', 4: '0', 5: '0%' }, 5);

  // 6) activity over time
  build_('By day', 'How much practice happened each day.',
    Q('todate(Col1),count(Col10),sum(Col9),avg(Col10)',
      "group by todate(Col1) order by todate(Col1) desc label todate(Col1) 'Day', count(Col10) 'Attempts', sum(Col9) 'Questions', avg(Col10) 'Average'"),
    { 1: 'dd.mm.yyyy', 2: '0', 3: '0', 4: '0%' }, 4);

  var ss = SpreadsheetApp.getActive();
  ss.setActiveSheet(ss.getSheetByName('Summary'));
  archiveSheet_();                                      // keeps the Archive hidden after the tabs were rebuilt
  SpreadsheetApp.getActive().toast('Analysis tabs are ready.', 'English hub', 5);
}

// A second table on the same tab: formula in `cell`, number-format 0% for `nCols` columns from column `firstCol`.
function blockOf_(name, cell, formula, firstCol, nCols) {
  var sh = SpreadsheetApp.getActive().getSheetByName(name);
  sh.getRange(cell).setFormula(formula);
  sh.getRange(cell).offset(0, 0, 1, firstCol).setFontWeight('bold').setBackground('#f1efe8');
  sh.setColumnWidths(sh.getRange(cell).getColumn(), 3, 100);
  var col = sh.getRange(4, firstCol, sh.getMaxRows() - 3, nCols);
  col.setNumberFormat('0%').setHorizontalAlignment('center');
  sh.setConditionalFormatRules(sh.getConditionalFormatRules().concat([
    SpreadsheetApp.newConditionalFormatRule().whenNumberLessThan(0.6).setBackground('#fde4e4').setRanges([col]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenNumberGreaterThanOrEqualTo(0.9).setBackground('#dcf5e6').setRanges([col]).build()
  ]));
}

function numberFormat_(name, firstCol, nCols, fmt) {
  var sh = SpreadsheetApp.getActive().getSheetByName(name);
  sh.getRange(4, firstCol, sh.getMaxRows() - 3, nCols).setNumberFormat(fmt).setHorizontalAlignment('center');
}
// The Summary is a matrix whose width depends on the data: make room, colour every topic column, put the tab first.
function finishSummary_() {
  var ss = SpreadsheetApp.getActive(), sh = ss.getSheetByName('Summary');
  if (sh.getMaxColumns() < 80) sh.insertColumnsAfter(sh.getMaxColumns(), 80 - sh.getMaxColumns());
  var body = sh.getRange(4, 4, sh.getMaxRows() - 3, sh.getMaxColumns() - 3);
  body.setNumberFormat('0%').setHorizontalAlignment('center');
  sh.setConditionalFormatRules([
    SpreadsheetApp.newConditionalFormatRule().whenNumberLessThan(0.6).setBackground('#fde4e4').setRanges([body]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenNumberGreaterThanOrEqualTo(0.9).setBackground('#dcf5e6').setRanges([body]).build()
  ]);
  sh.getRange(3, 4, 1, sh.getMaxColumns() - 3).setWrap(true).setHorizontalAlignment('center').setVerticalAlignment('middle');
  sh.setColumnWidths(4, sh.getMaxColumns() - 3, 90);
  sh.setFrozenColumns(3);
  ss.setActiveSheet(sh);
  ss.moveActiveSheet(1);
}

// The Roster: created once, never overwritten.
function rosterSheet_() {
  var ss = SpreadsheetApp.getActive();
  var sh = ss.getSheetByName(ROSTER);
  if (sh) return sh;
  sh = ss.insertSheet(ROSTER);
  sh.getRange('A1:D1').setValues([['Email (optional)', 'School year', 'Class', 'Name (as in eAsistent)']]).setFontWeight('bold');
  sh.getRange('B:D').setNumberFormat('@');
  sh.getRange('E1').setValue('Class list (automatic)').setFontWeight('bold');
  sh.getRange('F1').setValue('Display name (optional)').setFontWeight('bold');
  sh.getRange('H1').setValue('Category (teacher / guest / other, only for people WITHOUT a class)').setFontWeight('bold');
  sh.getRange('E2').setFormula('={"All";IFERROR(SORT(UNIQUE(FILTER(C2:C,C2:C<>""))),"")}');
  sh.getRange('G1').setValue('How to use').setFontWeight('bold');
  sh.getRange('G2').setValue('One row per pupil and school year. Fill the Email and/or the Name (surname and first name as in eAsistent, any order); School year like 2026-27 (blank = every year); Class e.g. 7.B');
  sh.getRange('G3').setValue('Every September: add the new rows (or copy the old ones and change the year and class).');
  sh.getRange('G4').setValue('After editing: menu English hub > Refresh classes from Roster.');
  sh.getRange('G5').setValue('Keep this Sheet private. Do not copy this tab into the public repository.');
  sh.getRange('G6').setValue('Display name (column F): only if the Classroom Tools show a name in the wrong order; write it as Firstname Surname.');
  sh.setFrozenRows(1);
  sh.setColumnWidth(1, 260);
  return sh;
}

// One-time set-up of the "Category" column (H) in the Roster: a header, a drop-down (teacher / guest / other) and a short note.
// Use it for accounts WITHOUT a class: type the e-mail (or the name), leave School year and Class empty, choose the category in column H.
// Results then shows them under Accounts > Teachers / Guests / Other instead of "no class"; they are left out of the class numbers.
function rosterCategorySetup() {
  var sh = rosterSheet_();
  sh.getRange('H1').setValue('Category (teacher / guest / other, only for people WITHOUT a class)').setFontWeight('bold');
  sh.getRange('H2:H500').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(['teacher', 'guest', 'other'], true).setAllowInvalid(false).build());
  sh.getRange('G7').setValue('Accounts WITHOUT a class (teachers, guests, former pupils): one row with the E-mail, leave School year and Class empty, choose teacher / guest / other in column H. They are shown separately in Results and are not part of the class numbers.');
  sh.setColumnWidth(8, 150);
  SpreadsheetApp.getUi().alert('Done. In the Roster, column H is now the Category column (drop-down: teacher / guest / other). For an account without a class add a row with the e-mail, leave School year and Class empty and choose the category in column H. Then reload the Results page.');
}

// Adds the accounts that have results this school year but are NOT in the Roster (no class, no category) as new Roster rows:
// e-mail and name filled in, School year / Class empty, Category pre-filled "teacher" for the addresses in TEACHER_EMAILS, otherwise empty
// for you to choose (teacher / guest / other) or to type the class of a pupil. Asks first; adds rows only, never changes or deletes anything.
function rosterAddUnlisted() {
  var ui = SpreadsheetApp.getUi(), ss = SpreadsheetApp.getActive(), rs = ss.getSheetByName(SHEET);
  if (!rs || rs.getLastRow() < 2) { ui.alert('No results yet.'); return; }
  rosterCategorySetupQuiet_();
  var ro = rosterSheet_(), year = schoolYear_(new Date()), cats = rosterCats_();
  var teachers = String(PropertiesService.getScriptProperties().getProperty('TEACHER_EMAILS') || '').toLowerCase().split(/[\s,;]+/).filter(String);
  var listed = {}; if (ro.getLastRow() > 1) ro.getRange(2, 1, ro.getLastRow() - 1, 1).getValues().forEach(function (r) { var e = String(r[0]).trim().toLowerCase(); if (e) listed[e] = 1; });
  var found = {};
  rs.getRange(2, 1, rs.getLastRow() - 1, NCOLS).getValues().forEach(function (r) {
    var e = String(r[1]).toLowerCase();
    if (!(r[0] instanceof Date) || String(r[10]) !== year || String(r[11]).trim() || !e || listed[e] || catFor_(cats, r[1], r[2], r[3])) return;
    found[e] = (String(r[3] || '') + ' ' + String(r[2] || '')).trim();
  });
  var list = Object.keys(found);
  if (!list.length) { ui.alert('Every account with results this school year is already in the Roster (with a class or a category).'); return; }
  var msg = list.length + ' account(s) have results but are not in the Roster:\n\n' + list.slice(0, 15).map(function (e) { return found[e] + '  <' + e + '>'; }).join('\n') + (list.length > 15 ? '\n...' : '') +
    '\n\nAdd them as new rows at the end of the Roster? (School year and Class stay empty; the Category is set to "teacher" for the teacher addresses and left empty for the others, so you choose teacher / guest / other, or type the class of a pupil.)';
  if (ui.alert('Add unlisted accounts to the Roster', msg, ui.ButtonSet.YES_NO) !== ui.Button.YES) return;
  var start = ro.getLastRow() + 1;
  var rows = list.map(function (e) { return [e, '', '', found[e], '', '', '', teachers.indexOf(e) >= 0 ? 'teacher' : '']; });
  ro.getRange(start, 2, rows.length, 3).setNumberFormat('@');
  ro.getRange(start, 1, rows.length, 8).setValues(rows);
  ui.alert('Added ' + rows.length + ' row(s) at the end of the Roster (from row ' + start + '). Choose the category in column H (or type the school year and class for a pupil), then reload the Results page.');
}
function rosterCategorySetupQuiet_() {
  var sh = rosterSheet_();
  if (!String(sh.getRange('H1').getValue()).trim()) sh.getRange('H1').setValue('Category (teacher / guest / other, only for people WITHOUT a class)').setFontWeight('bold');
  sh.getRange('H2:H500').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(['teacher', 'guest', 'other'], true).setAllowInvalid(false).build());
}

// A school year label list for the selector: "All" plus this year and the five before.
function yearList_() {
  var cur = schoolYear_(new Date()), start = Number(cur.slice(0, 4)), list = ['All'];
  for (var i = 0; i < 6; i++) list.push((start - i) + '-' + String(start - i + 1).slice(2));
  return list;
}

// Creates/rebuilds one tab: selectors in row 1, note in row 2, table from A3.
function build_(name, note, formula, formats, pctCol) {
  var ss = SpreadsheetApp.getActive();
  var sh = ss.getSheetByName(name) || ss.insertSheet(name);
  sh.clear();
  sh.getRange(1, 1, sh.getMaxRows(), sh.getMaxColumns()).clearFormat().clearDataValidations();   // clear() keeps old number formats
  var labels = [['A1', 'School year:'], ['C1', 'Class:'], ['E1', 'Book:'], ['G1', 'Level:']];
  labels.forEach(function (l) { sh.getRange(l[0]).setValue(l[1]).setFontWeight('bold').setHorizontalAlignment('right'); });
  var pick = function (cell, rule) {
    sh.getRange(cell).setNumberFormat('@').setValue('All').setDataValidation(rule)
      .setBackground('#e6eefc').setFontWeight('bold');
  };
  pick('B1', SpreadsheetApp.newDataValidation().requireValueInList(yearList_(), true).build());
  pick('D1', SpreadsheetApp.newDataValidation()
    .requireValueInRange(ss.getSheetByName(ROSTER).getRange('E2:E100'), true).setAllowInvalid(false).build());
  pick('F1', SpreadsheetApp.newDataValidation().requireValueInList(BOOK_IDS, true).build());
  pick('H1', SpreadsheetApp.newDataValidation().requireValueInList(LEVEL_LIST, true).build());
  sh.getRange('A3').setFormula(formula);
  sh.setFrozenRows(3);
  sh.getRange('A3:Z3').setFontWeight('bold').setBackground('#f1efe8');
  var rows = sh.getMaxRows() - 3;
  Object.keys(formats).forEach(function (c) { sh.getRange(4, Number(c), rows, 1).setNumberFormat(formats[c]); });
  // colour the percentage column: red < 60 %, green >= 90 % (pctCol 0 = none)
  if (pctCol) {
    var col = sh.getRange(4, pctCol, rows, 1);
    sh.setConditionalFormatRules([
      SpreadsheetApp.newConditionalFormatRule().whenNumberLessThan(0.6).setBackground('#fde4e4').setRanges([col]).build(),
      SpreadsheetApp.newConditionalFormatRule().whenNumberGreaterThanOrEqualTo(0.9).setBackground('#dcf5e6').setRanges([col]).build()
    ]);
  }
  sh.autoResizeColumns(1, 12);
  sh.getRange('A2').setValue(note).setFontColor('#6b7280');   // after resizing, so a long note does not widen column A
}

// ---------------------------------------------------------------- Razvojna skupina (docs/razvojna-skupina/RAZVOJNA-SKUPINA-PLAN.md, 6 Nov 2026)
// The school development team's section: pages team/ (home), team/strategije/ (teacher guide), team/dostop/ (access management).
// Every page of the section shows its content only after the Google sign-in of an account that is on the access list: pupils share
// the os-verzej.si domain, so access is NEVER granted by domain. The list is the hidden tab RS_Dostop (one row per person and role),
// edited by the teacher on team/dostop/ (only accounts in TEACHER_EMAILS may edit it; they also count as members of the team).
// RS_Nastavitve holds the links and dates the home page shows and the switch "rezultati_odprti" (which roles see the questionnaire
// results: skupina -> skupina,razrednik -> skupina,razrednik,ravnatelj,ucitelj). RS_Dnevnik logs every change of the list.
// RS_Vodnik holds the text of the guide "Učne strategije v razredu" (not in this public repository; imported once from the menu).
// No pupil data in any of these tabs.
var RS_ACCESS = 'RS_Dostop', RS_SETTINGS = 'RS_Nastavitve', RS_LOG = 'RS_Dnevnik', RS_GUIDE = 'RS_Vodnik';
var RS_ACCESS_HEADER = ['E-naslov', 'Ime', 'Vloga', 'Razred', 'Opomba', 'Spremenjeno', 'Spremenil'];
// skupina = razvojna skupina; szs = skupina za samoevalvacijo (decision of the teacher, 13 Nov 2026): sees everything the razvojna
// skupina sees and also the meetings page team/sestanki/. The admin (TEACHER_EMAILS) is in both.
var RS_ROLES = ['skupina', 'szs', 'razrednik', 'ucitelj', 'ravnatelj'];
// key, description; the values are typed on team/dostop/ (never in this file: the repository is public)
var RS_SETTING_KEYS = [
  ['obrazec_1vio', 'Obrazec »Kako se učim?« – 1. VIO (povezava)'],
  ['obrazec_2vio', 'Obrazec »Kako se učim?« – 2. VIO (povezava)'],
  ['obrazec_3vio', 'Obrazec »Kako se učim?« – 3. VIO (povezava)'],
  ['tisk_1vio', 'Vprašalnik 1. VIO za tisk – 1. in 2. razred (povezava)'],
  ['mapa', 'Mapa razvojne skupine na Drivu (povezava)'],
  ['kazalo', 'Kazalo – Samouravnavanje učenja (povezava)'],
  ['vprasalnik_jesen', 'Začetni vprašalnik (besedilo, npr. 11.–21. 11. 2026)'],
  ['vprasalnik_pomlad', 'Končni vprašalnik (besedilo, npr. spomladi 2027)'],
  ['rezultati_odprti', 'Kdo vidi rezultate vprašalnika: skupina | skupina,razrednik | skupina,razrednik,ravnatelj | vsi'],
  ['obvestila', 'Obvestila skupine na domači strani (vsaka vrstica je ena alineja; prazno = brez)'],
  ['strategija_meseca', 'Strategija meseca (koda, npr. ST06; prazno = brez)']
];
var RS_OPTIONAL_SETTINGS = ['obvestila', 'strategija_meseca'];   // may stay empty (no health-check warning)
var RS_GUIDE_SOURCE = 'https://raw.githubusercontent.com/noisyclassroom/english-tools/e1470c07cd909e14308d3fd9829dcbbb34daf948/docs/razvojna-skupina/strategije-v-razredu.html';

function rsSheet_(name, header) {
  var ss = SpreadsheetApp.getActive(), sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.appendRow(header); sh.setFrozenRows(1); sh.getRange(1, 1, 1, header.length).setFontWeight('bold');
    sh.getRange('A:Z').setNumberFormat('@');
    if (ss.getActiveSheet().getName() === name && ss.getSheetByName(SHEET)) ss.setActiveSheet(ss.getSheetByName(SHEET));
    sh.hideSheet();
  }
  return sh;
}
function rsAccessSheet_() { return rsSheet_(RS_ACCESS, RS_ACCESS_HEADER); }
function rsLogSheet_() { return rsSheet_(RS_LOG, ['Čas', 'Kdo', 'Kaj', 'Podrobnosti']); }
function rsGuideSheet_() { return rsSheet_(RS_GUIDE, ['Del', 'Vsebina', 'Uvoženo']); }
function rsSettingsSheet_() {
  var sh = rsSheet_(RS_SETTINGS, ['Ključ', 'Vrednost', 'Opis']);
  var have = {}; if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues().forEach(function (r) { have[String(r[0])] = 1; });
  var add = RS_SETTING_KEYS.filter(function (k) { return !have[k[0]]; }).map(function (k) { return [k[0], k[0] === 'rezultati_odprti' ? 'skupina' : '', k[1]]; });
  if (add.length) sh.getRange(sh.getLastRow() + 1, 1, add.length, 3).setValues(add);
  return sh;
}

// [{email, name, role, cls, note, changed, by}]
function rsAccessRows_() {
  var sh = SpreadsheetApp.getActive().getSheetByName(RS_ACCESS);
  if (!sh || sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, RS_ACCESS_HEADER.length).getValues().map(function (r) {
    return { email: String(r[0]).trim().toLowerCase(), name: String(r[1]).trim(), role: String(r[2]).trim().toLowerCase(), cls: String(r[3]).trim().toUpperCase(),
             note: String(r[4]).trim(), changed: String(r[5]), by: String(r[6]) };
  }).filter(function (r) { return r.email && RS_ROLES.indexOf(r.role) >= 0; });
}
function rsSettings_() {
  var o = {}; RS_SETTING_KEYS.forEach(function (k) { o[k[0]] = ''; });
  var sh = SpreadsheetApp.getActive().getSheetByName(RS_SETTINGS);
  if (sh && sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, 2).getValues().forEach(function (r) { if (o[String(r[0])] != null) o[String(r[0])] = String(r[1]).trim(); });
  if (!o.rezultati_odprti) o.rezultati_odprti = 'skupina';
  return o;
}
// the roles of one account; an account in TEACHER_EMAILS is the admin and always a member of the team
function rsWho_(email) {
  var e = String(email).toLowerCase(), admin = isTeacher_(e), roles = [], classes = [], name = '';
  rsAccessRows_().forEach(function (r) {
    if (r.email !== e) return;
    if (roles.indexOf(r.role) < 0) roles.push(r.role);
    if (r.role === 'razrednik' && r.cls && classes.indexOf(r.cls) < 0) classes.push(r.cls);
    if (r.name && !name) name = r.name;
  });
  if (admin && roles.indexOf('szs') < 0) roles.unshift('szs');
  if (roles.indexOf('szs') >= 0 && roles.indexOf('skupina') < 0) roles.push('skupina');   // SZS opens everything the razvojna skupina opens
  return { admin: admin, roles: roles, classes: classes, name: name };
}

// any account on the list: who am I, what may I open, the links and dates of the home page
function rsHomeReply_(d) {
  var who = verify_(d.token);
  if (!who) return out_({ ok: false, error: 'token' });
  var me = rsWho_(who.email);
  if (!me.roles.length) return out_({ ok: false, error: 'access' });
  rsVisit_(who.email, 'home');
  var s = rsSettings_(), open = s.rezultati_odprti.toLowerCase().split(/[\s,;]+/).filter(String);
  var month = null, code = String(s.strategija_meseca || '').toUpperCase();
  if (/^ST\d{2}$/.test(code)) {
    var gs = SpreadsheetApp.getActive().getSheetByName(RS_GUIDE);
    if (gs && gs.getLastRow() > 1) gs.getRange(2, 1, gs.getLastRow() - 1, 2).getValues().forEach(function (r) {
      if (String(r[0]) !== 'strategije') return;
      try { JSON.parse(String(r[1])).forEach(function (x) { if (x.c === code) month = x; }); } catch (e) {}
    });
    if (month) { var px = rsPickData_().rows[code]; if (px) { month.g = px.g; month.r = px.r; } }
  }
  return out_({ ok: true, admin: me.admin, roles: me.roles, classes: me.classes, name: me.name || who.first,
                settings: s, resultsOpen: open.indexOf('vsi') >= 0 ? RS_ROLES.slice() : open, month: month });
}

// the guide text, for any account on the list
function rsGuideReply_(d) {
  var who = verify_(d.token);
  if (!who) return out_({ ok: false, error: 'token' });
  if (!rsWho_(who.email).roles.length) return out_({ ok: false, error: 'access' });
  rsVisit_(who.email, 'guide');
  var sh = SpreadsheetApp.getActive().getSheetByName(RS_GUIDE), parts = {};
  if (sh && sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, 3).getValues().forEach(function (r) { parts[String(r[0])] = String(r[1]); parts._t = String(r[2]); });
  if (!parts.html) return out_({ ok: true, empty: true });
  var strat = []; try { strat = JSON.parse(parts.strategije || '[]'); } catch (e) {}
  return out_({ ok: true, html: parts.html, strat: strat, imported: parts._t });
}

// access management (admin only): the list, the settings and the last 200 log lines
function rsAccessReply_(d) {
  var who = verify_(d.token);
  if (!who || !isTeacher_(who.email)) return out_({ ok: false, error: 'token' });
  rsAccessSheet_(); rsSettingsSheet_();
  var log = [], lg = SpreadsheetApp.getActive().getSheetByName(RS_LOG);
  if (lg && lg.getLastRow() > 1) {
    var n = Math.min(200, lg.getLastRow() - 1);
    log = lg.getRange(lg.getLastRow() - n + 1, 1, n, 4).getValues().reverse().map(function (r) { return [String(r[0]), String(r[1]), String(r[2]), String(r[3])]; });
  }
  var labels = {}; RS_SETTING_KEYS.forEach(function (k) { labels[k[0]] = k[1]; });
  return out_({ ok: true, rows: rsAccessRows_(), settings: rsSettings_(), labels: labels, roles: RS_ROLES, log: log, me: who.email, domain: ALLOWED_DOMAIN });
}

// admin only: saves the WHOLE list (d.rows = [{email, name, role, cls, note}]) and the settings (d.settings = {key: value});
// every difference to what was stored is written to RS_Dnevnik
function rsAccessSetReply_(d) {
  var who = verify_(d.token);
  if (!who || !isTeacher_(who.email)) return out_({ ok: false, error: 'token' });
  var rows = d.rows instanceof Array ? d.rows.slice(0, 400) : null;
  if (!rows) return out_({ ok: false, error: 'data' });
  var clean = [], seen = {}, errors = [];
  rows.forEach(function (r, i) {
    var email = String(r.email || '').trim().toLowerCase(), role = String(r.role || '').trim().toLowerCase(), cls = String(r.cls || '').replace(/\s+/g, '').toUpperCase().replace(/^(\d)\.?([A-Z])$/, '$1.$2');
    if (!email && !r.name) return;                                                       // an empty line is ignored
    if (!/^[^\s@]+@[^\s@]+$/.test(email) || (ALLOWED_DOMAIN && email.split('@')[1] !== ALLOWED_DOMAIN)) { errors.push('vrstica ' + (i + 1) + ': e-naslov mora biti @' + ALLOWED_DOMAIN); return; }
    if (RS_ROLES.indexOf(role) < 0) { errors.push('vrstica ' + (i + 1) + ': neznana vloga'); return; }
    if (role === 'razrednik' && !/^[1-9]\.[A-Z]$/.test(cls)) { errors.push('vrstica ' + (i + 1) + ': razrednik potrebuje razred, npr. 5.A'); return; }
    if (role !== 'razrednik') cls = '';
    var k = email + '|' + role + '|' + cls;
    if (seen[k]) return; seen[k] = 1;
    clean.push({ email: email, name: clip_(r.name, 80), role: role, cls: cls, note: clip_(r.note, 120) });
  });
  if (errors.length) return out_({ ok: false, error: 'rows', details: errors.slice(0, 10) });

  var lock = LockService.getScriptLock(), skipped = []; lock.waitLock(20000);
  try {
    var sh = rsAccessSheet_(), old = rsAccessRows_(), now = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm'), by = String(who.email).toLowerCase();
    var key = function (r) { return r.email + '|' + r.role + '|' + r.cls; }, oldBy = {}, logRows = [];
    old.forEach(function (r) { oldBy[key(r)] = r; });
    var out = clean.map(function (r) {
      var o = oldBy[key(r)], same = o && o.name === r.name && o.note === r.note;
      if (!o) logRows.push([now, by, 'dodano', r.email + ' · ' + r.role + (r.cls ? ' ' + r.cls : '') + (r.name ? ' · ' + r.name : '')]);
      else if (!same) logRows.push([now, by, 'spremenjeno', r.email + ' · ' + r.role + (r.cls ? ' ' + r.cls : '') + ' · ime/opomba']);
      if (o) delete oldBy[key(r)];
      return [r.email, r.name, r.role, r.cls, r.note, same ? o.changed : now, same ? o.by : by];
    });
    Object.keys(oldBy).forEach(function (k) { var r = oldBy[k]; logRows.push([now, by, 'odstranjeno', r.email + ' · ' + r.role + (r.cls ? ' ' + r.cls : '')]); });
    if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, RS_ACCESS_HEADER.length).clearContent();
    if (out.length) sh.getRange(2, 1, out.length, RS_ACCESS_HEADER.length).setValues(out);

    if (d.settings && typeof d.settings === 'object') {
      var st = rsSettingsSheet_(), vals = st.getRange(2, 1, st.getLastRow() - 1, 2).getValues();
      vals.forEach(function (r, i) {
        var k = String(r[0]); if (!(k in d.settings)) return;
        var v = k === 'obvestila' ? String(d.settings[k] == null ? '' : d.settings[k]).split(/\r?\n/).map(function (x) { return clip_(x, 200).replace(/^'/, ''); }).filter(String).slice(0, 8).join('\n')
                                  : clip_(d.settings[k], 300);
        if (k === 'obvestila') v = v.replace(/^[=+\-@]/, "'$&");
        if (/^(obrazec_|tisk_|mapa|kazalo)/.test(k) && v && !/^https:\/\/(docs|drive)\.google\.com\//.test(v)) { skipped.push(k); return; }   // only Google links
        if (k === 'strategija_meseca') { v = v.toUpperCase(); if (v && !/^ST\d{2}$/.test(v)) { skipped.push(k); return; } }
        if (v !== String(r[1]).trim()) { st.getRange(i + 2, 2).setValue(v); logRows.push([now, by, 'nastavitev', k + ' = ' + (v || '(prazno)')]); }
      });
    }
    if (logRows.length) { var lg = rsLogSheet_(); lg.getRange(lg.getLastRow() + 1, 1, logRows.length, 4).setValues(logRows); }
  } finally { lock.releaseLock(); }
  return out_({ ok: true, changes: logRows.length, skipped: skipped });
}

// Menu: copies the guide "Učne strategije v razredu" into the hidden tab RS_Vodnik. The source is the last version (6 Nov 2026, commit e1470c0) in the
// repository's history (the file itself was removed from the public pages); run it again only to restore that version.
function rsGuideImport() {
  var ui = SpreadsheetApp.getUi();
  var r = UrlFetchApp.fetch(RS_GUIDE_SOURCE, { muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) { ui.alert('The guide could not be read (HTTP ' + r.getResponseCode() + ').'); return; }
  var t = r.getContentText(), a = t.indexOf('<div class="wrap">'), b = t.indexOf('<script>', a), m = /const S = (\[[\s\S]*?\n\]);/.exec(t);
  if (a < 0 || b < 0 || !m) { ui.alert('The guide does not look as expected; nothing was changed.'); return; }
  var strat; try { strat = JSON.parse(m[1].replace(/([{,]\s*)([a-z]{1,2})\s*:/g, '$1"$2":')); } catch (e) { ui.alert('The strategy list could not be read; nothing was changed.'); return; }
  var html = t.slice(a, b).replace(/^<div class="wrap">/, '').replace(/<\/div>\s*$/, '');
  var sh = rsGuideSheet_(), now = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm');
  if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, 3).clearContent();
  sh.getRange(2, 1, 2, 3).setValues([['html', html, now], ['strategije', JSON.stringify(strat), now]]);
  rsAccessSheet_(); rsSettingsSheet_();
  ui.alert('The guide is in the hidden tab ' + RS_GUIDE + ' (' + strat.length + ' strategies). Teachers on the access list see it on team/strategije/.');
}

// Strategy picker team/izbira/ (plan section "Strategy picker and lesson plan", decision 9). The cards come from RS_Vodnik (part "strategije");
// the extra fields live in the hidden tab RS_Izbira, which the guide import never touches: one row per strategy code with the types of
// content and the subject groups (separated by ";"), one sentence for thinking aloud, one reflection question and "Pregledano" (da = the team
// has reviewed the row). The row with the code VRSTE holds the list of content types in column B (the team may change it there).
// The text is not in this public repository: it was filled once with rspickseed and is edited in the Sheet.
var RS_PICK = 'RS_Izbira', RS_PICK_HEADER = ['Koda', 'Vrste vsebine', 'Sklopi', 'Glasno razmišljanje', 'Vprašanje za refleksijo', 'Pregledano'];
var RS_SKLOPI = ['JEZ', 'MAT', 'NAR', 'DRU', 'TEH', 'UMS'];
function rsPickData_() {
  var sh = SpreadsheetApp.getActive().getSheetByName(RS_PICK), types = [], rows = {};
  var list = function (v) { return String(v).split(';').map(function (x) { return x.trim(); }).filter(String); };
  if (sh && sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, RS_PICK_HEADER.length).getValues().forEach(function (r) {
    var c = String(r[0]).trim().toUpperCase(); if (!c) return;
    if (c === 'VRSTE') { types = list(r[1]); return; }
    rows[c] = { v: list(r[1]), s: list(r[2]).map(function (x) { return x.toUpperCase(); }), g: String(r[3]).trim(), r: String(r[4]).trim(), ok: /^da$/i.test(String(r[5]).trim()) };
  });
  return { types: types, rows: rows };
}
function rsPickReply_(d) {
  var who = verify_(d.token);
  if (!who) return out_({ ok: false, error: 'token' });
  var me = rsWho_(who.email);
  if (!me.roles.length) return out_({ ok: false, error: 'access' });
  rsVisit_(who.email, 'pick');
  var sh = SpreadsheetApp.getActive().getSheetByName(RS_GUIDE), strat = [];
  if (sh && sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, 2).getValues().forEach(function (r) { if (String(r[0]) === 'strategije') { try { strat = JSON.parse(String(r[1])); } catch (e) {} } });
  var p = rsPickData_();
  var month = String(rsSettings_().strategija_meseca || '').toUpperCase();   // the page always shows it as an extra card when it fits the triad
  return out_({ ok: true, admin: me.admin, strat: strat, types: p.types, pick: p.rows, sklopi: RS_SKLOPI, month: /^ST\d{2}$/.test(month) ? month : '', roles: me.roles });
}
// admin only, once: d.types = [names], d.rows = [[code, types "a; b", sklopi "NAR; DRU", think-aloud, reflection]]; refused when the tab has data
function rsPickSeedReply_(d) {
  var who = verify_(d.token);
  if (!who || !isTeacher_(who.email)) return out_({ ok: false, error: 'token' });
  if (!(d.rows instanceof Array) || !(d.types instanceof Array) || !d.rows.length || d.rows.length > 60 || !d.types.length || d.types.length > 12) return out_({ ok: false, error: 'data' });
  var sh = rsSheet_(RS_PICK, RS_PICK_HEADER);
  if (sh.getLastRow() > 1) return out_({ ok: false, error: 'exists' });
  var out = [['VRSTE', d.types.map(function (t) { return clip_(t, 40); }).join('; '), '', '', '', '']];
  d.rows.forEach(function (r) {
    if (!(r instanceof Array) || !/^ST\d{2}$/.test(String(r[0]))) return;
    out.push([String(r[0]), clip_(r[1], 300), clip_(r[2], 60), clip_(r[3], 300), clip_(r[4], 300), 'ne']);
  });
  sh.getRange(2, 1, out.length, RS_PICK_HEADER.length).setValues(out);
  var lg = rsLogSheet_(); lg.appendRow([Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm'), String(who.email).toLowerCase(), 'izbira', (out.length - 1) + ' strategij vpisanih (za pregled)']);
  return out_({ ok: true, rows: out.length - 1 });
}

// Team review of the picker fields (team/izbira/pregled/; decision of the teacher, 7 Nov 2026): every member of the development team sees
// each strategy's picker fields, says "v redu" or suggests a change, and sees the opinions of the others (names shown). The admin edits the
// row on the same page and marks it reviewed (Pregledano = da in RS_Izbira). Opinions are in the hidden tab RS_Pripombe; no pupil data.
var RS_NOTES = 'RS_Pripombe', RS_NOTES_HEADER = ['ID', 'Vpisano', 'Koda', 'E-naslov', 'Ime', 'Del', 'Mnenje', 'Besedilo'];
var RS_NOTE_PARTS = ['vse', 'v', 's', 'g', 'r'];
function rsTeam_(d) {
  var who = verify_(d.token); if (!who) return { error: 'token' };
  var me = rsWho_(who.email); if (me.roles.indexOf('skupina') < 0) return { error: 'access' };
  me.email = String(who.email).toLowerCase(); return me;
}
function rsGuideStrat_() {
  var sh = SpreadsheetApp.getActive().getSheetByName(RS_GUIDE), strat = [];
  if (sh && sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, 2).getValues().forEach(function (r) { if (String(r[0]) === 'strategije') { try { strat = JSON.parse(String(r[1])); } catch (e) {} } });
  return strat;
}
function rsPickReviewReply_(d) {
  var me = rsTeam_(d); if (me.error) return out_({ ok: false, error: me.error });
  rsVisit_(me.email, 'review');
  var p = rsPickData_(), notes = [], sh = SpreadsheetApp.getActive().getSheetByName(RS_NOTES);
  if (sh && sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, RS_NOTES_HEADER.length).getValues().forEach(function (r) {
    if (!r[0]) return;
    var em = String(r[3]).toLowerCase();
    notes.push({ id: String(r[0]), t: String(r[1]), c: String(r[2]), who: String(r[4]) || em.split('@')[0], part: String(r[5]), vote: String(r[6]), text: String(r[7]), mine: em === me.email });
  });
  var strat = rsGuideStrat_().map(function (x) { return { c: x.c, n: x.n, t: x.t, e: x.e, k: x.k }; });
  return out_({ ok: true, admin: me.admin, name: me.name, strat: strat, types: p.types, pick: p.rows, sklopi: RS_SKLOPI, notes: notes });
}
function rsPickNoteReply_(d) {
  var me = rsTeam_(d); if (me.error) return out_({ ok: false, error: me.error });
  var c = String(d.code || '').toUpperCase(), part = String(d.part || 'vse'), vote = String(d.vote || ''), text = String(d.text || '').trim();
  if (!rsGuideStrat_().some(function (x) { return x.c === c; }) || RS_NOTE_PARTS.indexOf(part) < 0 || ['ok', 'change'].indexOf(vote) < 0 || (vote === 'change' && !text)) return out_({ ok: false, error: 'data' });
  var sh = rsSheet_(RS_NOTES, RS_NOTES_HEADER), lock = LockService.getScriptLock(); lock.waitLock(20000);
  var id = 'N-' + Utilities.formatDate(new Date(), TZ, 'yyyyMMddHHmmss') + '-' + Math.random().toString(36).slice(2, 6);
  try {
    if (vote === 'ok' && sh.getLastRow() > 1) {          // one "v redu" per person and strategy: a repeated click does not add rows
      var ex = sh.getRange(2, 1, sh.getLastRow() - 1, 7).getValues();
      for (var i = 0; i < ex.length; i++) if (String(ex[i][2]) === c && String(ex[i][3]).toLowerCase() === me.email && String(ex[i][6]) === 'ok') return out_({ ok: true, id: String(ex[i][0]), same: true });
    }
    sh.appendRow([id, Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm'), c, me.email, me.name, part, vote, clip_(text, 500)]);
  } finally { lock.releaseLock(); }
  return out_({ ok: true, id: id });
}
function rsPickNoteDelReply_(d) {
  var me = rsTeam_(d); if (me.error) return out_({ ok: false, error: me.error });
  var sh = SpreadsheetApp.getActive().getSheetByName(RS_NOTES); if (!sh || sh.getLastRow() < 2) return out_({ ok: false, error: 'notfound' });
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var ids = sh.getRange(2, 1, sh.getLastRow() - 1, 4).getValues();
    for (var i = 0; i < ids.length; i++) if (String(ids[i][0]) === String(d.id) && String(ids[i][3]).toLowerCase() === me.email) { sh.deleteRow(i + 2); return out_({ ok: true }); }
  } finally { lock.releaseLock(); }
  return out_({ ok: false, error: 'notfound' });
}
// admin only: d.code, d.v [types], d.s [sklopi], d.g, d.r, d.ok (true = Pregledano da)
function rsPickEditReply_(d) {
  var who = verify_(d.token);
  if (!who || !isTeacher_(who.email)) return out_({ ok: false, error: 'token' });
  var c = String(d.code || '').toUpperCase(), p = rsPickData_();
  if (!rsGuideStrat_().some(function (x) { return x.c === c; }) || !(d.v instanceof Array) || !(d.s instanceof Array)) return out_({ ok: false, error: 'data' });
  var v = d.v.map(String).filter(function (x) { return p.types.indexOf(x) >= 0; }), sk = d.s.map(function (x) { return String(x).toUpperCase(); }).filter(function (x) { return RS_SKLOPI.indexOf(x) >= 0; });
  var row = [c, v.join('; '), sk.join('; '), clip_(String(d.g || '').trim(), 300), clip_(String(d.r || '').trim(), 300), d.ok ? 'da' : ''];
  var sh = rsSheet_(RS_PICK, RS_PICK_HEADER), lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var n = sh.getLastRow() - 1, codes = n > 0 ? sh.getRange(2, 1, n, 1).getValues() : [], at = -1;
    codes.forEach(function (x, i) { if (String(x[0]).trim().toUpperCase() === c) at = i; });
    if (at < 0) sh.appendRow(row); else sh.getRange(at + 2, 1, 1, row.length).setValues([row]);
    rsLogSheet_().appendRow([Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm'), String(who.email).toLowerCase(), 'izbira', c + (d.ok ? ' urejeno, pregledano' : ' urejeno')]);
  } finally { lock.releaseLock(); }
  return out_({ ok: true, row: rsPickData_().rows[c] });
}

// Observation sheet team/opazovanje/ (OBSERVATION-PLAN.md steps 1-2; decisions of the teacher, 6 Nov 2026: everyone on the access list may
// record, the data goes to a SEPARATE private Sheet "Samouravnavanje – opazovanja" whose ID is the script property OBS_SHEET_ID; it is created
// in the owner's Drive the first time anyone saves). One row per lesson × class × strategy. No pupil data: class only, and the help text
// asks for no names in Tema / Opombe. Everyone sees and edits only their own rows; the team analysis comes later (step 3).
var OBS_HEADER = ['ID', 'Vpisano', 'Šolsko leto', 'Datum ure', 'Učitelj', 'Razred', 'Triada', 'Sklop', 'Predmet', 'Strategija', 'Faza', 'Tema',
                  'Trajanje', 'Učinkovitost', 'Sodelovanje', 'Odziv', 'Samostojna uporaba', 'Opombe', 'Spremenjeno', 'Priprava'];
var OBS_SUBJECTS = { JEZ: ['SLJ', 'TJA', 'TJN'], MAT: ['MAT'], NAR: ['NIT', 'NAR', 'BIO', 'KEM', 'FIZ'], DRU: ['SPO', 'DRU', 'ZGO', 'GEO', 'DKE'],
                     TEH: ['TIT', 'RAČ', 'izbirni predmet'], UMS: ['LUM', 'GUM', 'ŠPO'] };
function obsBook_(create) {
  var p = PropertiesService.getScriptProperties(), id = p.getProperty('OBS_SHEET_ID');
  if (id) { try { return SpreadsheetApp.openById(id); } catch (e) { if (!create) return null; } }
  if (!create) return null;
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    id = p.getProperty('OBS_SHEET_ID');
    if (id) { try { return SpreadsheetApp.openById(id); } catch (e) {} }
    var ss = SpreadsheetApp.create('Samouravnavanje – opazovanja');
    var sh = ss.getSheets()[0].setName('Opazovanja');
    sh.appendRow(OBS_HEADER); sh.setFrozenRows(1); sh.getRange(1, 1, 1, OBS_HEADER.length).setFontWeight('bold'); sh.getRange('A:T').setNumberFormat('@');
    var rz = ss.insertSheet('Razredi'); rz.appendRow(['Razred (vsak september posodobi)']); rz.getRange('A:A').setNumberFormat('@');
    rz.getRange(2, 1, 9, 1).setValues([1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (g) { return [g + '.A']; }));
    p.setProperty('OBS_SHEET_ID', ss.getId());
    return ss;
  } finally { lock.releaseLock(); }
}
function obsClasses_(ss) {
  var rz = ss && ss.getSheetByName('Razredi'), out = [];
  if (rz && rz.getLastRow() > 1) rz.getRange(2, 1, rz.getLastRow() - 1, 1).getValues().forEach(function (r) {
    var c = String(r[0]).replace(/\s+/g, '').toUpperCase().replace(/^(\d)\.?([A-Z])$/, '$1.$2'); if (/^[1-9]\.[A-Z]$/.test(c) && out.indexOf(c) < 0) out.push(c);
  });
  return out.length ? out : [1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (g) { return g + '.A'; });
}
function obsStrategies_() {
  var sh = SpreadsheetApp.getActive().getSheetByName(RS_GUIDE), out = [];
  if (sh && sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, 2).getValues().forEach(function (r) {
    if (String(r[0]) === 'strategije') { try { JSON.parse(String(r[1])).forEach(function (x) { out.push({ c: x.c, n: x.n, t: x.t }); }); } catch (e) {} }
  });
  return out;
}
// a lesson date as yyyy-MM-dd, also when the Sheet turned the cell into a date (26 Nov 2026: the form needs this exact form)
function obsDay_(v) { if (v instanceof Date) return Utilities.formatDate(v, TZ, 'yyyy-MM-dd'); var s = String(v || '').trim(); return /^[0-9]{4}-[0-9]{2}-[0-9]{2}/.test(s) ? s.slice(0, 10) : s; }
// the "Vpisano" time kept when a row is edited: the Sheet may have turned it into a date (26 Nov 2026: String(date) gave "Thu Nov 26 2026 …")
function obsStamp_(v) { return v instanceof Date ? Utilities.formatDate(v, TZ, 'yyyy-MM-dd HH:mm') : String(v || ''); }
function obsRowOut_(r) {
  return { id: String(r[0]), date: obsDay_(r[3]), cls: String(r[5]), sklop: String(r[7]), subj: String(r[8]), strat: String(r[9]), phase: Number(r[10]) || 0,
           topic: String(r[11]), mins: Number(r[12]) || 0, eff: Number(r[13]) || 0, part: Number(r[14]) || 0, react: Number(r[15]) || 0, own: String(r[16]), note: String(r[17]),
           plan: String(r[19] || '') };
}
function rsObsReply_(d) {
  var who = verify_(d.token);
  if (!who) return out_({ ok: false, error: 'token' });
  if (!rsWho_(who.email).roles.length) return out_({ ok: false, error: 'access' });
  rsVisit_(who.email, 'obs');
  var rw = rsWho_(who.email), team = rw.roles.indexOf('skupina') >= 0;
  var ss = obsBook_(false), me = String(who.email).toLowerCase(), year = schoolYear_(new Date()), mine = [];
  var sh = ss && ss.getSheetByName('Opazovanja');
  if (sh && sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, OBS_HEADER.length).getValues().forEach(function (r) {
    if (String(r[4]).toLowerCase() === me && String(r[2]) === year) mine.push(obsRowOut_(r));
  });
  mine.sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; });
  var plans = [], teamPlans = [];
  planRows_(ss).forEach(function (r) {
    if (String(r[2]) !== year) return;
    if (String(r[4]).toLowerCase() === me) plans.push(planRowOut_(r, true)); else if (team) teamPlans.push(planRowOut_(r, false));
  });
  return out_({ ok: true, year: year, classes: obsClasses_(ss), strat: obsStrategies_(), subjects: OBS_SUBJECTS, mine: mine, plans: plans, teamPlans: teamPlans,
                team: team, name: rw.name, notes: team ? obsNotes_(me) : [] });
}
// Team feedback on the observation sheet itself (decision of the teacher, 8 Nov 2026): members of the development team (role skupina)
// leave remarks on the form while it is still being tested; everyone in the team sees them with names. Stored in RS_Pripombe with
// Koda OPAZ (Pregled Izbire shows only strategy codes, so these never appear there); Del = which part of the page. No pupil data.
var OBS_NOTE_CODE = 'OPAZ', OBS_NOTE_PARTS = ['vse', 'obrazec', 'lestvice', 'seznami', 'pregled', 'drugo'];
function obsNotes_(me) {
  var sh = SpreadsheetApp.getActive().getSheetByName(RS_NOTES), notes = [];
  if (sh && sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, RS_NOTES_HEADER.length).getValues().forEach(function (r) {
    if (!r[0] || String(r[2]) !== OBS_NOTE_CODE) return;
    var em = String(r[3]).toLowerCase();
    notes.push({ id: String(r[0]), t: String(r[1]), who: String(r[4]) || em.split('@')[0], part: String(r[5]), text: String(r[7]), mine: em === me });
  });
  return notes;
}
function rsObsNoteReply_(d) {
  var me = rsTeam_(d); if (me.error) return out_({ ok: false, error: me.error });
  var part = String(d.part || 'vse'), text = String(d.text || '').trim();
  if (OBS_NOTE_PARTS.indexOf(part) < 0 || !text) return out_({ ok: false, error: 'data' });
  var sh = rsSheet_(RS_NOTES, RS_NOTES_HEADER), lock = LockService.getScriptLock(); lock.waitLock(20000);
  var id = 'N-' + Utilities.formatDate(new Date(), TZ, 'yyyyMMddHHmmss') + '-' + Math.random().toString(36).slice(2, 6);
  try { sh.appendRow([id, Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm'), OBS_NOTE_CODE, me.email, me.name, part, 'change', clip_(text, 500)]); }
  finally { lock.releaseLock(); }
  return out_({ ok: true, id: id });
}
// d.row = {id?, date 'yyyy-MM-dd', cls, sklop, subj, strat, phase 1-4, topic, mins 5-45, eff 1-5, part 1-4, react 1-5, own da|ne|še ne vem, note}
function rsObsSaveReply_(d) {
  var r0 = d.row || {};
  if (!r0.id && r0.classes instanceof Array && r0.classes.length) {          // d.row.classes = ['7.B', '7.C']: one lesson, several classes
    var cs = []; r0.classes.forEach(function (c) { c = String(c).replace(/\s+/g, '').toUpperCase(); if (cs.indexOf(c) < 0) cs.push(c); });
    if (cs.length > 6 || cs.some(function (c) { return !/^[1-9]\.[A-Z]$/.test(c); })) return out_({ ok: false, error: 'data', details: ['razredi'] });
    var ids = [];
    for (var i = 0; i < cs.length; i++) {
      var one = JSON.parse(rsObsSaveReply_({ token: d.token, row: Object.assign({}, r0, { cls: cs[i], classes: null }) }).getContent());
      if (!one.ok) { one.saved = ids; return out_(one); }
      ids.push(one.id);
    }
    return out_({ ok: true, id: ids[0], ids: ids, classes: cs });
  }
  var who = verify_(d.token);
  if (!who) return out_({ ok: false, error: 'token' });
  if (!rsWho_(who.email).roles.length) return out_({ ok: false, error: 'access' });
  var r = d.row || {}, bad = [], int = function (v, a, b) { v = Number(v); return v === Math.round(v) && v >= a && v <= b ? v : null; };
  var date = /^\d{4}-\d{2}-\d{2}$/.test(String(r.date)) ? new Date(String(r.date) + 'T12:00:00') : null;
  if (!date || isNaN(date) || date > new Date(Date.now() + 864e5) || date < new Date(Date.now() - 400 * 864e5)) bad.push('datum');
  var cls = String(r.cls || '').toUpperCase(); if (!/^[1-9]\.[A-Z]$/.test(cls)) bad.push('razred');
  var sk = String(r.sklop || ''); if (!OBS_SUBJECTS[sk]) bad.push('sklop');
  var subj = String(r.subj || ''); if (OBS_SUBJECTS[sk] && OBS_SUBJECTS[sk].indexOf(subj) < 0) bad.push('predmet');
  var st = obsStrategies_().filter(function (x) { return x.c === r.strat; })[0]; if (!st) bad.push('strategija');
  var tri = cls ? Math.ceil(Number(cls[0]) / 3) : 0; if (st && (st.t || []).indexOf(tri) < 0) bad.push('strategija ni za to triado');
  var ph = int(r.phase, 1, 4), mins = int(r.mins, 5, 45), eff = int(r.eff, 1, 5), part = int(r.part, 1, 4), react = int(r.react, 1, 5);
  if (!ph) bad.push('faza'); if (!mins) bad.push('trajanje'); if (!eff) bad.push('učinkovitost'); if (!part) bad.push('sodelovanje'); if (!react) bad.push('odziv');
  var own = ['da', 'ne', 'še ne vem'].indexOf(String(r.own)) >= 0 ? String(r.own) : 'še ne vem';
  if (bad.length) return out_({ ok: false, error: 'data', details: bad });
  var ss = obsBook_(true), sh = ss.getSheetByName('Opazovanja'), me = String(who.email).toLowerCase();
  var now = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm'), ds = Utilities.formatDate(date, TZ, 'yyyy-MM-dd');
  var planId = r.plan && planRows_(ss).some(function (x) { return String(x[0]) === String(r.plan) && String(x[4]).toLowerCase() === me; }) ? String(r.plan) : '';
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    if (String(sh.getRange(1, OBS_HEADER.length).getValue()) !== 'Priprava') sh.getRange(1, OBS_HEADER.length).setValue('Priprava').setFontWeight('bold');
    var row = [null, now, schoolYear_(date), ds, me, cls, tri, sk, subj, st.c, ph, clip_(r.topic, 100), mins, eff, part, react, own, clip_(r.note, 300), now, planId];
    if (r.id) {
      var n = sh.getLastRow() - 1, ids = n > 0 ? sh.getRange(2, 1, n, 5).getValues() : [], at = -1;
      ids.forEach(function (x, i) { if (String(x[0]) === String(r.id)) at = i; });
      if (at < 0 || String(ids[at][4]).toLowerCase() !== me) return out_({ ok: false, error: 'notfound' });
      var old = sh.getRange(at + 2, 1, 1, OBS_HEADER.length).getValues()[0];
      row[0] = String(r.id); row[1] = obsStamp_(old[1]);
      sh.getRange(at + 2, 1, 1, OBS_HEADER.length).setValues([row]);
    } else {
      row[0] = 'OBS-' + Utilities.formatDate(new Date(), TZ, 'yyyyMMddHHmmss') + '-' + Math.random().toString(36).slice(2, 6);
      sh.appendRow(row);
    }
  } finally { lock.releaseLock(); }
  return out_({ ok: true, id: row[0] });
}
function rsObsDeleteReply_(d) {
  var who = verify_(d.token);
  if (!who) return out_({ ok: false, error: 'token' });
  var ss = obsBook_(false), sh = ss && ss.getSheetByName('Opazovanja'), me = String(who.email).toLowerCase();
  if (!sh || sh.getLastRow() < 2) return out_({ ok: false, error: 'notfound' });
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var ids = sh.getRange(2, 1, sh.getLastRow() - 1, 5).getValues();
    for (var i = 0; i < ids.length; i++) if (String(ids[i][0]) === String(d.id) && String(ids[i][4]).toLowerCase() === me) { sh.deleteRow(i + 2); return out_({ ok: true }); }
  } finally { lock.releaseLock(); }
  return out_({ ok: false, error: 'notfound' });
}

// Saved lesson plans (decision of the teacher, 26 Nov 2026: plan and observation are linked, "Moje ure" on the observation sheet; the author
// and the development team (role skupina) can open a plan, only the author edits or deletes it). Tab "Priprave" of the same private Sheet.
// A plan holds only what the picker page shows: class (or only the triad), subject, type of material, strategy, step, topic, minutes.
// No pupil data. The plan text itself is not stored: the page rebuilds it from the guide (so a corrected guide text shows in old plans too).
var PLAN_HEADER = ['ID', 'Vpisano', 'Šolsko leto', 'Datum ure', 'Učitelj', 'Ime', 'Razred', 'VIO', 'Sklop', 'Predmet', 'Vrsta snovi', 'Strategija',
                   'Korak', 'Tema', 'Minute', 'Iz vseh strategij', 'Spremenjeno', 'Uvod'];
// 'Uvod' (26 Nov 2026, wish of the teacher): the teacher's own text of the introduction, empty = the guide's text; at most 400 characters
function planSheet_(ss, create) {
  var sh = ss && ss.getSheetByName('Priprave');
  if (sh) {
    if (create && String(sh.getRange(1, PLAN_HEADER.length).getValue()) !== 'Uvod') sh.getRange(1, PLAN_HEADER.length).setValue('Uvod').setFontWeight('bold');   // a tab made before the column existed
    return sh;
  }
  if (!create) return sh;
  sh = ss.insertSheet('Priprave'); sh.appendRow(PLAN_HEADER); sh.setFrozenRows(1);
  sh.getRange(1, 1, 1, PLAN_HEADER.length).setFontWeight('bold'); sh.getRange('A:R').setNumberFormat('@');
  return sh;
}
function planRows_(ss) {
  var sh = planSheet_(ss, false);
  return sh && sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, PLAN_HEADER.length).getValues().filter(function (r) { return r[0]; }) : [];
}
// e-mails never leave the server: the team sees the author's name from the access list
function planRowOut_(r, mine) {
  var m = []; try { m = JSON.parse(String(r[14])); } catch (e) {}
  return { id: String(r[0]), date: obsDay_(r[3]), mine: !!mine, name: String(r[5]) || (mine ? '' : 'učitelj'), cls: String(r[6]), vio: Number(r[7]) || 0,
           sklop: String(r[8]), subj: String(r[9]), type: String(r[10]), strat: String(r[11]), step: Number(r[12]) || 0, topic: String(r[13]),
           mins: m instanceof Array ? m : [], all: String(r[15]) === 'da', changed: String(r[16]), uvod: String(r[17] || '') };
}
function rsPlanReply_(d) {
  var who = verify_(d.token);
  if (!who) return out_({ ok: false, error: 'token' });
  var rw = rsWho_(who.email); if (!rw.roles.length) return out_({ ok: false, error: 'access' });
  var me = String(who.email).toLowerCase(), team = rw.roles.indexOf('skupina') >= 0;
  var r = planRows_(obsBook_(false)).filter(function (x) { return String(x[0]) === String(d.id); })[0];
  if (!r) return out_({ ok: false, error: 'notfound' });
  var mine = String(r[4]).toLowerCase() === me;
  if (!mine && !team) return out_({ ok: false, error: 'access' });
  return out_({ ok: true, plan: planRowOut_(r, mine) });
}
// d.plan = {id?, date 'yyyy-MM-dd', cls '' | '6.B', vio 1-3, subj, type, strat, step 1-4, topic, mins [5 × 0-90], all true|false}
function rsPlanSaveReply_(d) {
  var who = verify_(d.token);
  if (!who) return out_({ ok: false, error: 'token' });
  var rw = rsWho_(who.email); if (!rw.roles.length) return out_({ ok: false, error: 'access' });
  var r = d.plan || {}, bad = [], int = function (v, a, b) { v = Number(v); return v === Math.round(v) && v >= a && v <= b ? v : null; };
  var date = /^\d{4}-\d{2}-\d{2}$/.test(String(r.date)) ? new Date(String(r.date) + 'T12:00:00') : null;
  if (!date || isNaN(date) || date > new Date(Date.now() + 400 * 864e5) || date < new Date(Date.now() - 400 * 864e5)) bad.push('datum');
  var cl = String(r.cls || '').split(/[,;+]/).map(function (c) { return c.replace(/\s+/g, '').toUpperCase().replace(/^(\d)\.?([A-Z])$/, '$1.$2'); }).filter(String);
  var tri = []; cl.forEach(function (c) { var t = Math.ceil(Number(c[0]) / 3); if (tri.indexOf(t) < 0) tri.push(t); });
  if (cl.length > 6 || cl.some(function (c) { return !/^[1-9]\.[A-Z]$/.test(c); })) bad.push('razred'); else if (tri.length > 1) bad.push('razredi iz različnih VIO');
  var cls = cl.join(', '), vio = cl.length ? tri[0] : int(r.vio, 1, 3); if (!vio) bad.push('VIO');
  var subj = String(r.subj || ''), sk = Object.keys(OBS_SUBJECTS).filter(function (k) { return OBS_SUBJECTS[k].indexOf(subj) >= 0; })[0]; if (!sk) bad.push('predmet');
  var type = String(r.type || ''); if (rsPickData_().types.indexOf(type) < 0) bad.push('vrsta snovi');
  var st = obsStrategies_().filter(function (x) { return x.c === r.strat; })[0]; if (!st) bad.push('strategija');
  var step = int(r.step, 1, 4); if (!step) bad.push('korak');
  var mins = r.mins instanceof Array && r.mins.length === 5 ? r.mins.map(function (v) { return int(v, 0, 90); }) : [null];
  if (mins.some(function (v) { return v === null; })) bad.push('minute');
  if (bad.length) return out_({ ok: false, error: 'data', details: bad });
  var ss = obsBook_(true), sh = planSheet_(ss, true), me = String(who.email).toLowerCase();
  var now = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm'), ds = Utilities.formatDate(date, TZ, 'yyyy-MM-dd');
  var row = [null, now, schoolYear_(date), ds, me, clip_(rw.name, 80), cls, vio, sk, subj, type, st.c, step, clip_(r.topic, 100), JSON.stringify(mins), r.all ? 'da' : 'ne', now, clip_(r.uvod, 400)];
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    if (r.id) {
      var n = sh.getLastRow() - 1, ids = n > 0 ? sh.getRange(2, 1, n, 5).getValues() : [], at = -1;
      ids.forEach(function (x, i) { if (String(x[0]) === String(r.id)) at = i; });
      if (at < 0 || String(ids[at][4]).toLowerCase() !== me) return out_({ ok: false, error: 'notfound' });
      row[0] = String(r.id); row[1] = obsStamp_(sh.getRange(at + 2, 2).getValue());
      sh.getRange(at + 2, 1, 1, PLAN_HEADER.length).setValues([row]);
    } else {
      row[0] = 'PRI-' + Utilities.formatDate(new Date(), TZ, 'yyyyMMddHHmmss') + '-' + Math.random().toString(36).slice(2, 6);
      sh.appendRow(row);
    }
  } finally { lock.releaseLock(); }
  return out_({ ok: true, id: row[0], plan: planRowOut_(row, true) });
}
function rsPlanDeleteReply_(d) {
  var who = verify_(d.token);
  if (!who) return out_({ ok: false, error: 'token' });
  var ss = obsBook_(false), sh = planSheet_(ss, false), me = String(who.email).toLowerCase(), id = String(d.id || '');
  if (!sh || sh.getLastRow() < 2 || !id) return out_({ ok: false, error: 'notfound' });
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var ids = sh.getRange(2, 1, sh.getLastRow() - 1, 5).getValues(), at = -1;
    ids.forEach(function (x, i) { if (String(x[0]) === id && String(x[4]).toLowerCase() === me) at = i; });
    if (at < 0) return out_({ ok: false, error: 'notfound' });
    sh.deleteRow(at + 2);
    var ob = ss.getSheetByName('Opazovanja'), col = OBS_HEADER.length, unlinked = 0;
    if (ob && ob.getLastRow() > 1) {
      var v = ob.getRange(2, col, ob.getLastRow() - 1, 1).getValues();
      v.forEach(function (x, i) { if (String(x[0]) === id) { ob.getRange(i + 2, col).setValue(''); unlinked++; } });
    }
  } finally { lock.releaseLock(); }
  return out_({ ok: true, unlinked: unlinked });
}

// Teacher activity (30 Nov 2026, decision of the teacher, agreed with the school): per colleague, with names, only the admin sees it.
// One row per day, person and part of the site (opened at least once that day); hidden tab RS_Obiski of this Sheet. English exercises are
// counted only for staff accounts (access list or TEACHER_EMAILS), never for pupils. Kept for the school year (see DATA-PROTECTION.md).
var RS_VISITS = 'RS_Obiski', RS_VISITS_HEADER = ['Datum', 'E-naslov', 'Del'];
var RS_PARTS = [['home', 'Domača stran'], ['guide', 'Priročnik'], ['pick', 'Izbira strategije'], ['obs', 'Opazovalni list'], ['results', 'Rezultati'],
                ['zbor', 'Predstavitev za zbor'], ['review', 'Pregled Izbire'], ['meet', 'Sestanki SZS'], ['ex', 'Angleške vaje']];
function rsVisit_(email, part) {
  try {
    var e = String(email || '').toLowerCase(); if (!e) return;
    var day = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd'), key = 'vis|' + day + '|' + e + '|' + part, c = CacheService.getScriptCache();
    if (c.get(key)) return;                                         // already counted today (duplicates after a cache loss are removed when read)
    rsSheet_(RS_VISITS, RS_VISITS_HEADER).appendRow([day, e, part]);
    c.put(key, '1', 21600);
  } catch (err) {}
}
function rsIsStaff_(email) {
  var e = String(email || '').toLowerCase(), c = CacheService.getScriptCache(), k = 'staff|' + e, v = c.get(k);
  if (v) return v === '1';
  var yes = isTeacher_(e) || rsAccessRows_().some(function (r) { return r.email === e; });
  c.put(k, yes ? '1' : '0', 21600); return yes;
}
// d.from, d.to 'yyyy-MM-dd' (empty = everything): per person the days with a visit per part, the last visit, saved plans and observations,
// and finished English exercises (Results and Puzzles tabs) in that time
function rsUsageReply_(d) {
  var who = verify_(d.token); if (!who || !isTeacher_(who.email)) return out_({ ok: false, error: 'token' });
  var ok = function (x) { return /^\d{4}-\d{2}-\d{2}$/.test(String(x || '')); }, from = ok(d.from) ? String(d.from) : '0000-00-00', to = ok(d.to) ? String(d.to) : '9999-12-31';
  var inR = function (day) { return day >= from && day <= to; }, day = function (v) { return v instanceof Date ? Utilities.formatDate(v, TZ, 'yyyy-MM-dd') : String(v || '').slice(0, 10); };
  var P = {}, person = function (e) { return P[e] = P[e] || { name: '', roles: [], days: {}, parts: {}, last: '', plans: 0, obs: 0, ex: 0 }; };
  rsAccessRows_().forEach(function (r) { var x = person(r.email); if (!x.name && r.name) x.name = r.name; var role = r.role + (r.cls ? ' ' + r.cls : ''); if (x.roles.indexOf(role) < 0) x.roles.push(role); });
  String(PropertiesService.getScriptProperties().getProperty('TEACHER_EMAILS') || '').split(/[\s,;]+/).filter(String).forEach(function (e) { var x = person(e.toLowerCase()); if (x.roles.indexOf('admin') < 0) x.roles.unshift('admin'); });
  var first = '', vs = SpreadsheetApp.getActive().getSheetByName(RS_VISITS), seen = {};
  if (vs && vs.getLastRow() > 1) vs.getRange(2, 1, vs.getLastRow() - 1, 3).getValues().forEach(function (r) {
    var dd = day(r[0]), e = String(r[1]).toLowerCase(), part = String(r[2]); if (!e || !dd) return;
    if (!first || dd < first) first = dd;
    if (!P[e] || !inR(dd) || seen[dd + e + part]) return; seen[dd + e + part] = 1;
    var x = P[e]; x.parts[part] = (x.parts[part] || 0) + 1; x.days[dd] = 1; if (dd > x.last) x.last = dd;
  });
  var ob = obsBook_(false);
  if (ob) {
    planRows_(ob).forEach(function (r) { var e = String(r[4]).toLowerCase(); if (P[e] && inR(day(r[1]))) P[e].plans++; });
    var os = ob.getSheetByName('Opazovanja');
    if (os && os.getLastRow() > 1) os.getRange(2, 1, os.getLastRow() - 1, 5).getValues().forEach(function (r) { var e = String(r[4]).toLowerCase(); if (P[e] && inR(day(r[1]))) P[e].obs++; });
  }
  [SHEET, PSHEET].forEach(function (n) {
    var sh = SpreadsheetApp.getActive().getSheetByName(n);
    if (sh && sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, 2).getValues().forEach(function (r) { var e = String(r[1]).toLowerCase(); if (P[e] && r[0] instanceof Date && inR(day(r[0]))) P[e].ex++; });
  });
  var people = Object.keys(P).map(function (e) { var x = P[e]; return { name: x.name || e.split('@')[0], roles: x.roles, parts: x.parts, days: Object.keys(x.days).length, last: x.last, plans: x.plans, obs: x.obs, ex: x.ex }; });
  return out_({ ok: true, parts: RS_PARTS, people: people, from: from, to: to, since: first, today: Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd') });
}

// ---------------------------------------------------------------- duels and league (docs/COMPETITION-PLAN.md, decisions of the teacher 9 Dec 2026; groups of up to 5 added the same day)
// Voluntary: only pupils who join take part; others see them only by a nickname and grade. A **match** is a duel (2 players) or a small
// competition (up to 5): the creator invites 1–4 players by nickname, everybody plays the same 10 questions within 2 days, the result is a
// ranking (more right answers first, then the shorter time).
// Consent (decision of the teacher, 9 Dec 2026): an invited pupil first accepts or declines; the match starts when at least one has accepted,
// and then everyone who accepted plays (the creator too). Other players see only those who accepted (never who was invited or said no), and
// a pupil can switch invitations off ("Others may invite me", Igralci column G = 'ne'). 10 Dec 2026: the teacher can set up a competition
// for up to 30 joined pupils (they still accept; the teacher does not play; 1–7 days; Tekme column J = '1'), and the league has four tables
// (points, wins, accuracy, activity) for the week, the month or the school year. Hidden tabs: Igralci (players), Tekme (matches), Tekme_igralci (one row per
// player of a match). League points: right answers in the saved exercise results from the day of joining (a Match: 1 point, CMP_MATCH_PTS), + points for every finished match played (by kind, CMP_PLAY),
// + the place bonus (+1 per player beaten × the kind's factor, cmpBonus_). Switch: script property CMP_ON = 1 (teacher and Roster test pupils can
// always use it).
var CMP_PLAYERS = 'Igralci', CMP_PLAYERS_HEADER = ['E-naslov', 'Razred', 'Vzdevek', 'Pridružen', 'Izstopil', 'Spremenil učitelj', 'Brez povabil'];
var CMP_MATCHES = 'Tekme', CMP_MATCHES_HEADER = ['ID', 'Ustvarjen', 'Ustvaril', 'Knjiga', 'Enota', 'Naslov', 'Vrsta', 'Vprašanja (JSON)', 'Rok', 'Učitelj'];
var CMP_TEACH_MAX = 30, CMP_DAY_MAX = 20;   // the teacher: 20 matches a day (11 Dec 2026; was 10, before that 5), every one gives points, no limit for the same pair
// question kinds (10 Dec 2026: reading, picture, sort, spell added; the page builds them from the exercise files, the times are set there)
var CMP_KINDS = ['vocab', 'mixed', 'reading', 'picture', 'sort', 'spell'];
// points for playing a finished match, by kind – about the same per minute (11 Dec 2026, the teacher: quick kinds scored more than reading).
// The place bonus (11 Dec 2026, the teacher: a quick win scored too much): +1 for every player you beat (a worse place), × the kind's factor
// CMP_WIN, rounded – the last place and a full tie get nothing. The league is computed live, so this counts for every match played before too.
var CMP_PLAY = { vocab: 2, picture: 2, spell: 2, mixed: 3, sort: 3, reading: 6 };
var CMP_WIN = { vocab: 1, picture: 1, spell: 1, mixed: 1.5, sort: 1.5, reading: 3 };
function cmpBonus_(kind, beaten) { return Math.round(beaten * (CMP_WIN[kind] || 1)); }
// a finished Match exercise gives 1 league point, not 1 per pair (18 Dec 2026, the teacher: pupils climbed the league with many quick Matches)
var CMP_MATCH_PTS = 1;
var CMP_PARTS = 'Tekme_igralci', CMP_PARTS_HEADER = ['ID tekme', 'E-naslov', 'Vloga', 'Stanje', 'Začetek', 'Odgovori', 'Točke', 'Čas (ms)'];
var CMP_MAX_OPP = 9;   // a pupil invites up to 9 (11 Dec 2026, the teacher: 10 players; was 4)
var CMP_BAD = ['fuck', 'shit', 'sex', 'kurac', 'pizd', 'jeb', 'kurb', 'drek', 'nazi', 'hitler', 'bitch', 'idiot', 'debil', 'peder'];
function cmpOn_() { return PropertiesService.getScriptProperties().getProperty('CMP_ON') === '1'; }
function cmpRows_(tab, header) {
  var sh = rsSheet_(tab, header);
  if (sh.getLastColumn() < header.length) sh.getRange(1, 1, 1, header.length).setValues([header]);   // a column added later (Brez povabil)
  return { sh: sh, rows: sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, header.length).getValues() : [] }; }
// Sheets turns 'yyyy-MM-dd HH:mm' into a date; read it back as the same text (10 Dec 2026: league points and daily limits missed it)
function cmpStamp_(v) { return v instanceof Date ? Utilities.formatDate(v, TZ, 'yyyy-MM-dd HH:mm') : String(v || ''); }
function cmpDay_(v) { return v instanceof Date ? Utilities.formatDate(v, TZ, 'yyyy-MM-dd') : String(v || '').slice(0, 10); }
// who is asking: {email, cls, grade, test, teacher, P: players tab, at: row index or -1, nick}
function cmpWho_(d) {
  var who = verify_(d.token); if (!who) return { error: 'token' };
  var email = String(who.email).toLowerCase(), year = schoolYear_(new Date()), cls = classFor_(rosterRows_(), email, who.first, who.last, year);
  var ts = testSet_(), test = isTest_(ts, email, who.first, who.last), teacher = isTeacher_(email);
  var P = cmpRows_(CMP_PLAYERS, CMP_PLAYERS_HEADER), at = -1;
  P.rows.forEach(function (r, i) { if (String(r[0]).toLowerCase() === email && !r[4]) at = i; });
  return { email: email, cls: cls, grade: cls ? Number(String(cls)[0]) || 0 : 0, test: test, teacher: teacher, P: P, at: at, nick: at >= 0 ? String(P.rows[at][2]) : '' };
}
function cmpAllowed_(w) { return cmpOn_() || w.teacher || w.test; }
function cmpNickOk_(n) {
  n = String(n || '').trim(); if (!/^[A-Za-z0-9ČčŠšŽžĆćĐđ_-]{3,16}$/.test(n)) return '';
  var low = n.toLowerCase(); if (CMP_BAD.some(function (b) { return low.indexOf(b) >= 0; })) return '';
  return n;
}
function cmpPlayersMap_(P) { var m = {}; P.rows.forEach(function (r) { if (!r[4]) m[String(r[0]).toLowerCase()] = { nick: String(r[2]), cls: String(r[1]), joined: cmpDay_(r[3]), noInvites: String(r[6] || '') === 'ne' }; }); return m; }
// all matches with their players: [{id, created, creator, book, set, title, kind, deadline, qs (JSON string), row, players: [{email, role, state,
// start, score, time, row}], status, ranking}]. Player state: invited (not answered yet), accepted (may play), declined, played; the creator
// is 'accepted' from the start. Match status (computed): invite (nobody has accepted yet), open (playing), done (ranking final),
// declined (all invited said no), expired (2 days over and fewer than 2 played).
function cmpMatches_() {
  var M = cmpRows_(CMP_MATCHES, CMP_MATCHES_HEADER), T = cmpRows_(CMP_PARTS, CMP_PARTS_HEADER), byId = {}, list = [], now = new Date().getTime();
  M.rows.forEach(function (r, i) {
    var o = { id: String(r[0]), created: cmpStamp_(r[1]), creator: String(r[2]).toLowerCase(), book: String(r[3]), set: String(r[4]), title: String(r[5]), kind: String(r[6]),
      qs: String(r[7]), deadline: Number(r[8]) || 0, teacher: String(r[9] || '') === '1', row: i, players: [] };
    byId[o.id] = o; list.push(o);
  });
  T.rows.forEach(function (r, i) {
    var o = byId[String(r[0])]; if (!o) return;
    o.players.push({ email: String(r[1]).toLowerCase(), role: String(r[2]), state: String(r[3]), start: Number(r[4]) || 0, score: r[6] === '' ? null : Number(r[6]), time: Number(r[7]) || 0, row: i });
  });
  list.forEach(function (o) {
    var others = o.players.filter(function (p) { return p.email !== o.creator; }), st = function (p, x) { return p.state === x; };
    var late = o.deadline && now > o.deadline, played = o.players.filter(function (p) { return st(p, 'played'); });
    var yes = others.filter(function (p) { return st(p, 'accepted') || st(p, 'played'); }).length;
    var pending = o.players.some(function (p) { return st(p, 'invited') || st(p, 'accepted'); });
    if (others.length && others.every(function (p) { return st(p, 'declined'); })) o.status = 'declined';
    else if (late) o.status = played.length >= 2 ? 'done' : 'expired';
    else if (!yes) o.status = 'invite';
    else o.status = pending ? 'open' : played.length >= 2 ? 'done' : 'expired';
    o.ranking = [];
    if (o.status === 'done') {
      played.sort(function (a, b) { return b.score - a.score || a.time - b.time; });
      played.forEach(function (p, k) {
        var prev = o.ranking[k - 1];
        p.place = prev && prev.score === p.score && prev.time === p.time ? prev.place : k + 1;
        o.ranking.push(p);
      });
      played.forEach(function (p) { p.bonus = cmpBonus_(o.kind, played.filter(function (q) { return q.place > p.place; }).length); });
    }
  });
  return { list: list, M: M, T: T };
}
function cmpMeReply_(d) {
  var w = cmpWho_(d); if (w.error) return out_({ ok: false, error: w.error });
  var res = { ok: true, on: cmpOn_(), allowed: cmpAllowed_(w), pupil: !!w.cls, teacher: w.teacher, joined: w.at >= 0, nick: w.nick, grade: w.grade, maxOpp: CMP_MAX_OPP };
  if (!res.allowed || w.at < 0) return out_(res);
  var PM = cmpPlayersMap_(w.P), nickOf = function (e) { return PM[e] ? PM[e].nick : 'a former player'; }, gradeOf = function (e) { return PM[e] ? Number(PM[e].cls[0]) || 0 : 0; };
  res.invites = !(PM[w.email] && PM[w.email].noInvites);
  res.players = Object.keys(PM).filter(function (e) { return e !== w.email && !PM[e].noInvites; }).map(function (e) { return { nick: PM[e].nick, grade: Number(PM[e].cls[0]) || 0 }; })
    .sort(function (a, b) { return a.nick.localeCompare(b.nick); });
  res.duels = cmpMatches_().list.filter(function (o) { return o.players.some(function (p) { return p.email === w.email && !(p.state === 'declined' && o.status !== 'invite' && o.status !== 'open'); }); })
    .reverse().slice(0, 30).map(function (o) {
    var mine = o.players.filter(function (p) { return p.email === w.email; })[0], done = o.status === 'done', creator = o.creator === w.email, live = o.status === 'invite' || o.status === 'open';
    // shown: the creator and everyone who accepted; invited pupils and those who said no are only counted, and only for the creator
    var shown = o.players.filter(function (p) { return p.email === o.creator || p.email === w.email || p.state === 'accepted' || p.state === 'played'; });
    return { id: o.id, mine: creator, creator: o.teacher ? 'Teacher' : nickOf(o.creator), byTeacher: o.teacher, title: o.title, kind: o.kind, status: o.status, deadline: String(o.deadline), n: o.players.length,
      myState: mine.state, myScore: mine.score, myTime: mine.time, myPlace: done ? mine.place || 0 : 0, myBonus: done ? mine.bonus || 0 : 0,
      needsMe: live && (mine.state === 'invited' || (mine.state === 'accepted' && o.status === 'open')),
      waiting: creator ? o.players.filter(function (p) { return p.state === 'invited'; }).length : 0, said_no: creator ? o.players.filter(function (p) { return p.state === 'declined'; }).length : 0,
      players: shown.map(function (p) { return { nick: p.email === w.email ? w.nick : nickOf(p.email), grade: gradeOf(p.email), me: p.email === w.email, state: p.state,
        score: done || p.email === w.email ? p.score : null, time: done ? p.time : 0, place: done ? p.place || 0 : 0 }; })
        .sort(function (a, b) { return (a.place || 99) - (b.place || 99); }) };
  });
  return out_(res);
}
function cmpJoinReply_(d) {
  var w = cmpWho_(d); if (w.error) return out_({ ok: false, error: w.error });
  if (!cmpAllowed_(w)) return out_({ ok: false, error: 'paused' });
  if (!w.cls) return out_({ ok: false, error: 'nopupil' });
  var nick = cmpNickOk_(d.nick); if (!nick) return out_({ ok: false, error: 'nick' });
  var taken = w.P.rows.some(function (r, i) { return !r[4] && i !== w.at && String(r[2]).toLowerCase() === nick.toLowerCase(); }); if (taken) return out_({ ok: false, error: 'taken' });
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    if (w.at >= 0) w.P.sh.getRange(w.at + 2, 3).setValue(nick);
    else w.P.sh.appendRow([w.email, w.cls, nick, Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd'), '', '', '']);
  } finally { lock.releaseLock(); }
  return out_({ ok: true, nick: nick });
}
function cmpLeaveReply_(d) {
  var w = cmpWho_(d); if (w.error) return out_({ ok: false, error: w.error });
  if (w.at < 0) return out_({ ok: true });
  w.P.sh.getRange(w.at + 2, 5).setValue(Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd'));
  return out_({ ok: true });
}
// a reading text: like clip_, but the line breaks stay (title, paragraphs); at most 1500 characters
function cmpText_(v) {
  var s = String(v == null ? '' : v).replace(/\r/g, '').replace(/[ \t]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, 1500);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}
function cmpQs_(x) {
  var qs = (x.qs instanceof Array ? x.qs : []).slice(0, 10).map(function (q) {
      var o = { q: clip_(q.q, 200), o: (q.o || []).slice(0, 4).map(function (t) { return clip_(t, 120); }), a: Number(q.a) };
      if (x.kind === 'reading' && q.x) o.x = cmpText_(q.x);             // the reading text shown above the question
      return o; })
    .filter(function (q) { return q.q && q.o.length >= 2 && q.a >= 0 && q.a < q.o.length; });
  return qs.length === 10 && CMP_KINDS.indexOf(x.kind) >= 0 ? qs : null;
}
function cmpNewId_(C) { var id; do { id = 'T' + Utilities.formatDate(new Date(), TZ, 'yyMMddHHmmss') + Math.floor(Math.random() * 9000 + 1000); } while (C.list.some(function (o) { return o.id === id; })); return id; }
// d.duel = {opps: [nicknames] (1–4; `opp` = one nickname also works), book, set, title, kind 'vocab'|'mixed', qs: [{q, o: [options], a: index}] × 10}
function cmpChallengeReply_(d) {
  var w = cmpWho_(d); if (w.error) return out_({ ok: false, error: w.error });
  if (!cmpAllowed_(w)) return out_({ ok: false, error: 'paused' }); if (w.at < 0) return out_({ ok: false, error: 'notjoined' });
  var x = d.duel || {}, PM = cmpPlayersMap_(w.P), byNick = {};
  Object.keys(PM).forEach(function (e) { byNick[PM[e].nick] = e; });
  var names = (x.opps instanceof Array ? x.opps : x.opp ? [x.opp] : []).map(String), opps = [];
  if (names.length > CMP_MAX_OPP) return out_({ ok: false, error: 'toomany' });
  names.forEach(function (n) { var e = byNick[n]; if (e && e !== w.email && opps.indexOf(e) < 0) opps.push(e); });
  if (!opps.length || opps.length !== names.length || opps.some(function (e) { return PM[e].noInvites; })) return out_({ ok: false, error: 'opp' });
  var qs = cmpQs_(x); if (!qs) return out_({ ok: false, error: 'data' });
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var C = cmpMatches_(), today = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd');
    var mineOpen = C.list.filter(function (o) { return o.creator === w.email && (o.status === 'open' || o.status === 'invite'); }).length;
    var todays = C.list.filter(function (o) { return !o.teacher && o.created.slice(0, 10) === today && o.players.some(function (p) { return p.email === w.email; }); });
    if (mineOpen >= 3) return out_({ ok: false, error: 'limit_open' }); if (todays.length >= CMP_DAY_MAX) return out_({ ok: false, error: 'limit_day' });
    var id = cmpNewId_(C), deadline = new Date().getTime() + 2 * 864e5;      // the id is unique, also for two matches in the same second
    C.M.sh.appendRow([id, Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm'), w.email, clip_(x.book, 20), clip_(x.set, 60), clip_(x.title, 80), x.kind, JSON.stringify(qs), String(deadline), '']);
    C.T.sh.appendRow([id, w.email, 'creator', 'accepted', '', '', '', '']);
    opps.forEach(function (e) { C.T.sh.appendRow([id, e, 'invited', 'invited', '', '', '', '']); });
  } finally { lock.releaseLock(); }
  return out_({ ok: true, id: id });
}
// the match and the asking player's entry
function cmpMine_(w, id) {
  var C = cmpMatches_(), o = C.list.filter(function (m) { return m.id === String(id); })[0]; if (!o) return { error: 'notfound' };
  var p = o.players.filter(function (q) { return q.email === w.email; })[0]; if (!p) return { error: 'notfound' };
  return { C: C, o: o, p: p };
}
function cmpStartReply_(d) {
  var w = cmpWho_(d); if (w.error) return out_({ ok: false, error: w.error }); if (!cmpAllowed_(w)) return out_({ ok: false, error: 'paused' });
  var m = cmpMine_(w, d.id); if (m.error) return out_({ ok: false, error: m.error });
  var o = m.o, p = m.p;
  if (['expired', 'declined', 'done'].indexOf(o.status) >= 0 || p.state === 'played' || p.state === 'declined') return out_({ ok: false, error: 'closed' });
  if (p.state === 'invited') return out_({ ok: false, error: 'accept' });
  if (o.status !== 'open') return out_({ ok: false, error: 'notyet' });      // nobody has accepted yet
  var started = p.start;
  if (!started) { started = new Date().getTime(); m.C.T.sh.getRange(p.row + 2, 5).setValue(String(started)); }
  var qs = []; try { qs = JSON.parse(o.qs); } catch (e) {}
  var n = o.players.filter(function (q) { return q.state === 'accepted' || q.state === 'played'; }).length;
  return out_({ ok: true, title: o.title, kind: o.kind, started: started, n: n, qs: qs.map(function (q) { var o = { q: q.q, o: q.o }; if (q.x) o.x = q.x; return o; }) });
}
// d.answers = [option index or -1] × 10, d.times = [ms] × 10 (used only if the start time is missing)
function cmpAnswerReply_(d) {
  var w = cmpWho_(d); if (w.error) return out_({ ok: false, error: w.error });
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var m = cmpMine_(w, d.id); if (m.error) return out_({ ok: false, error: m.error });
    var o = m.o, p = m.p; if (p.state !== 'accepted' || !p.start) return out_({ ok: false, error: 'closed' });
    var qs = []; try { qs = JSON.parse(o.qs); } catch (e) {}
    var ans = (d.answers || []).slice(0, qs.length).map(Number), times = (d.times || []).slice(0, qs.length).map(function (t) { return Math.max(0, Math.min(25000, Number(t) || 0)); });
    var score = qs.reduce(function (s, q, k) { return s + (ans[k] === q.a ? 1 : 0); }, 0);
    var time = new Date().getTime() - p.start;                         // the server's clock from the first start (a reload does not reset it)
    if (!(time > 0)) time = times.reduce(function (a, b) { return a + b; }, 0);
    m.C.T.sh.getRange(p.row + 2, 4, 1, 5).setValues([['played', String(p.start), JSON.stringify(ans), String(score), String(time)]]);
  } finally { lock.releaseLock(); }
  var m2 = cmpMine_(w, d.id), o2 = m2.o, PM = cmpPlayersMap_(w.P), done = o2.status === 'done';
  return out_({ ok: true, score: score, time: time, right: qs.map(function (q) { return q.a; }), status: o2.status, place: done ? m2.p.place : 0, bonus: done ? m2.p.bonus : 0,
    ranking: done ? o2.ranking.map(function (r) { return { nick: r.email === w.email ? w.nick : PM[r.email] ? PM[r.email].nick : 'a former player', me: r.email === w.email, place: r.place, score: r.score, time: r.time }; }) : [] });
}
function cmpDeclineReply_(d) {
  var w = cmpWho_(d); if (w.error) return out_({ ok: false, error: w.error });
  var m = cmpMine_(w, d.id); if (m.error) return out_({ ok: false, error: m.error });
  if (m.o.creator === w.email || m.p.state !== 'invited' || ['invite', 'open'].indexOf(m.o.status) < 0) return out_({ ok: false, error: 'closed' });
  m.C.T.sh.getRange(m.p.row + 2, 4).setValue('declined'); return out_({ ok: true });
}
function cmpAcceptReply_(d) {
  var w = cmpWho_(d); if (w.error) return out_({ ok: false, error: w.error }); if (!cmpAllowed_(w)) return out_({ ok: false, error: 'paused' });
  var m = cmpMine_(w, d.id); if (m.error) return out_({ ok: false, error: m.error });
  if (m.p.state !== 'invited' || ['invite', 'open'].indexOf(m.o.status) < 0) return out_({ ok: false, error: 'closed' });
  m.C.T.sh.getRange(m.p.row + 2, 4).setValue('accepted'); return out_({ ok: true });
}
// d.invites true/false: may others invite me?
function cmpPrefsReply_(d) {
  var w = cmpWho_(d); if (w.error) return out_({ ok: false, error: w.error }); if (w.at < 0) return out_({ ok: false, error: 'notjoined' });
  cmpRows_(CMP_PLAYERS, CMP_PLAYERS_HEADER);                                    // makes sure the column exists
  w.P.sh.getRange(w.at + 2, 7).setValue(d.invites ? '' : 'ne'); return out_({ ok: true, invites: !!d.invites });
}
// league points per player e-mail in [from, to]: right answers in finished activities (from the day of joining) + finished matches
// statistics per player e-mail in [from, to] (only from the day of joining): points (right answers in finished exercises + CMP_PLAY[kind]
// per finished match played + the place bonus, cmpBonus_), exercises (finished exercises and puzzles), matches (finished matches played), wins (1st place with a
// bonus, so a full tie is not a win), right / asked (answers in the matches played, finished or not). For the teacher's report (18 Dec 2026):
// exPts / matchPts (points from exercises; from Match exercises), playPts / bonusPts (from finished matches: for playing; place bonus), losses (finished,
// not 1st), time (ms in the matches played), kinds {kind: matches played}, opps {e-mail: 1} (different opponents who played the same match)
function cmpStats_(PM, from, to, list) {
  var st = {}; Object.keys(PM).forEach(function (e) { st[e] = { points: 0, exercises: 0, matches: 0, wins: 0, right: 0, asked: 0,
    exPts: 0, matchPts: 0, playPts: 0, bonusPts: 0, losses: 0, time: 0, kinds: {}, opps: {} }; });
  // the same exercise (tab + topic + activity) counts for points once a day, with its best result (11 Dec 2026, the teacher: repeating an
  // easy quiz must not climb the league); every finished one still counts for Activity
  var best = {};
  [SHEET, PSHEET].forEach(function (n) {
    var sh = SpreadsheetApp.getActive().getSheetByName(n); if (!sh || sh.getLastRow() < 2) return;
    sh.getRange(2, 1, sh.getLastRow() - 1, 9).getValues().forEach(function (r) {
      var e = String(r[1]).toLowerCase(); if (!st[e] || !(r[0] instanceof Date)) return;
      var day = Utilities.formatDate(r[0], TZ, 'yyyy-MM-dd'); if (day < from || day > to || day < PM[e].joined) return;
      var isMatch = String(r[6]).trim().toLowerCase() === 'match', k = [e, day, n, String(r[5]), String(r[6])].join('|'), v = Math.max(0, Math.min(100, Number(r[7]) || 0));
      if (isMatch) v = v > 0 ? CMP_MATCH_PTS : 0;
      st[e].exercises++; if (v > (best[k] || 0)) { var add = v - (best[k] || 0); st[e].points += add; if (isMatch) st[e].matchPts += add; else st[e].exPts += add; best[k] = v; }
    });
  });
  (list || cmpMatches_().list).forEach(function (o) {
    var day = o.created.slice(0, 10); if (day < from || day > to) return;
    o.players.forEach(function (p) { var x = st[p.email]; if (!x || p.state !== 'played') return; x.right += p.score || 0; x.asked += 10; x.time += p.time || 0;
      x.kinds[o.kind] = (x.kinds[o.kind] || 0) + 1; o.players.forEach(function (q) { if (q.email !== p.email && q.state === 'played') x.opps[q.email] = 1; }); });
    if (o.status !== 'done') return;
    o.ranking.forEach(function (p) { var x = st[p.email]; if (!x) return; var play = CMP_PLAY[o.kind] || 2; x.points += play + (p.bonus || 0); x.playPts += play; x.bonusPts += p.bonus || 0;
      x.matches++; if (p.place === 1 && p.bonus) x.wins++; else if (p.place > 1) x.losses++; });
  });
  return st;
}
function cmpPoints_(PM, from, to, list) { var st = cmpStats_(PM, from, to, list), o = {}; Object.keys(st).forEach(function (e) { o[e] = st[e].points; }); return o; }
function cmpPeriod_(period) {
  var now = new Date(), day = Utilities.formatDate(now, TZ, 'yyyy-MM-dd');
  if (period === 'month') return [day.slice(0, 8) + '01', day];
  if (period === 'year') { var y = Number(day.slice(0, 4)), m = Number(day.slice(5, 7)); return [(m >= 9 ? y : y - 1) + '-09-01', day]; }   // the school year
  var dow = (Number(Utilities.formatDate(now, TZ, 'u')) || 1) - 1, mon = new Date(now.getTime() - dow * 864e5);   // u = 1 (Monday) … 7
  return [Utilities.formatDate(mon, TZ, 'yyyy-MM-dd'), day];
}
// d.period 'week'|'month', d.scope 'school'|'grade'
// d.period 'week'|'month'|'year', d.scope 'school'|'grade', d.type 'points'|'wins'|'accuracy'|'active'. Accuracy only for players with at
// least 3 matches played in the period. The teacher gets every row with the real name and class (for the class overview).
var CMP_TYPES = { points: function (x) { return x.points; }, wins: function (x) { return x.wins; }, accuracy: function (x) { return x.asked >= 30 ? Math.round(x.right / x.asked * 100) : null; },
  active: function (x) { return x.exercises + x.matches; } };
function cmpLeagueReply_(d) {
  var w = cmpWho_(d); if (w.error) return out_({ ok: false, error: w.error }); if (!cmpAllowed_(w)) return out_({ ok: false, error: 'paused' });
  var type = CMP_TYPES[d.type] ? d.type : 'points', val = CMP_TYPES[type];
  var PM = cmpPlayersMap_(w.P), pr = cmpPeriod_(['month', 'year'].indexOf(d.period) >= 0 ? d.period : 'week'), st = cmpStats_(PM, pr[0], pr[1]);
  var list = Object.keys(PM).filter(function (e) { return w.teacher || d.scope !== 'grade' || Number(PM[e].cls[0]) === w.grade; })
    .map(function (e) { return { e: e, nick: PM[e].nick, grade: Number(PM[e].cls[0]) || 0, value: val(st[e]), st: st[e] }; }).filter(function (x) { return x.value != null; })
    .sort(function (a, b) { return b.value - a.value || a.nick.localeCompare(b.nick); });
  var place = 0, last = null; list.forEach(function (x, k) { if (x.value !== last) { place = k + 1; last = x.value; } x.place = place; });
  var meRow = list.filter(function (x) { return x.e === w.email; })[0];
  var res = { ok: true, type: type, from: pr[0], to: pr[1], top: list.slice(0, 20).map(function (x) { return { place: x.place, nick: x.nick, grade: x.grade, value: x.value, points: x.value, me: x.e === w.email }; }),
    me: meRow ? { place: meRow.place, value: meRow.value, points: meRow.value, of: list.length } : null };
  if (w.teacher) {
    var names = cmpNames_();
    res.all = list.map(function (x) { return { place: x.place, name: names[x.e] || x.e.split('@')[0], nick: x.nick, cls: PM[x.e].cls, value: x.value, points: x.st.points, exercises: x.st.exercises,
      matches: x.st.matches, wins: x.st.wins, accuracy: x.st.asked ? Math.round(x.st.right / x.st.asked * 100) : null,
      exPts: x.st.exPts, matchPts: x.st.matchPts, duelPts: x.st.playPts + x.st.bonusPts, bonusPts: x.st.bonusPts, losses: x.st.losses, played: x.st.asked / 10,
      secPerQ: x.st.asked ? Math.round(x.st.time / x.st.asked / 100) / 10 : null, kinds: x.st.kinds, opps: Object.keys(x.st.opps).length }; });
    res.top = [];                                                      // the teacher uses the full list
  }
  return out_(res);
}
// the pupil's place in this week's league, for the line in "My progress" on the exercise page (10 Dec 2026). Only for pupils who joined;
// null for everyone else. The whole week table is cached for 5 minutes, so the exercise page does not read the Results again on every visit.
function cmpHomeLine_(email) {
  var P = cmpRows_(CMP_PLAYERS, CMP_PLAYERS_HEADER), PM = cmpPlayersMap_(P); if (!PM[email]) return null;
  var cache = null, T = null; try { cache = CacheService.getScriptCache(); T = JSON.parse(cache.get('cmpWeekLine') || 'null'); } catch (e) {}
  if (!T || !T.t || !T.t[email]) {
    var pr = cmpPeriod_('week'), pts = cmpPoints_(PM, pr[0], pr[1]);
    var list = Object.keys(PM).map(function (e) { return [e, pts[e] || 0]; }).sort(function (a, b) { return b[1] - a[1]; }), place = 0, last = null;
    T = { of: list.length, t: {} }; list.forEach(function (x, k) { if (x[1] !== last) { place = k + 1; last = x[1]; } T.t[x[0]] = [place, x[1]]; });
    try { if (cache) cache.put('cmpWeekLine', JSON.stringify(T), 300); } catch (e2) {}
  }
  var me = T.t[email]; return me ? { place: me[0], points: me[1], of: T.of } : null;
}
// real names from the Roster (teacher views only)
function cmpNames_() {
  var sh = SpreadsheetApp.getActive().getSheetByName(ROSTER), shown = {};
  if (sh && sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, 4).getValues().forEach(function (r) { var e = String(r[0]).trim().toLowerCase(); if (e && !shown[e]) shown[e] = String(r[3]).trim(); });
  return shown;
}
// teacher: a competition for chosen joined pupils. d.comp = {rows: [player row indexes from cmpadmin], days 1–7, book, set, title, kind, qs}.
// Pupils who switched invitations off are left out (reported back); everybody else still accepts or says no; the teacher does not play.
function cmpTeachNewReply_(d) {
  var who = verify_(d.token); if (!who || !isTeacher_(who.email)) return out_({ ok: false, error: 'token' });
  var x = d.comp || {}, P = cmpRows_(CMP_PLAYERS, CMP_PLAYERS_HEADER), PM = cmpPlayersMap_(P), emails = [], skipped = [];
  (x.rows instanceof Array ? x.rows : []).forEach(function (i) {
    var r = P.rows[Number(i)]; if (!r || r[4]) return; var e = String(r[0]).toLowerCase(); if (emails.indexOf(e) >= 0) return;
    if (PM[e] && PM[e].noInvites) skipped.push(PM[e].nick); else emails.push(e);
  });
  if (emails.length < 2) return out_({ ok: false, error: 'few', skipped: skipped });
  if (emails.length > CMP_TEACH_MAX) return out_({ ok: false, error: 'toomany' });
  var qs = cmpQs_(x); if (!qs) return out_({ ok: false, error: 'data' });
  var days = Math.max(1, Math.min(7, Math.round(Number(x.days) || 2)));
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var C = cmpMatches_(), id = cmpNewId_(C), teacher = String(who.email).toLowerCase();
    C.M.sh.appendRow([id, Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm'), teacher, clip_(x.book, 20), clip_(x.set, 60), clip_(x.title, 80), x.kind, JSON.stringify(qs), String(new Date().getTime() + days * 864e5), '1']);
    emails.forEach(function (e) { C.T.sh.appendRow([id, e, 'invited', 'invited', '', '', '', '']); });
  } finally { lock.releaseLock(); }
  return out_({ ok: true, id: id, invited: emails.length, skipped: skipped });
}
// teacher: players with real names, the matches, the pause switch
function cmpAdminReply_(d) {
  var who = verify_(d.token); if (!who || !isTeacher_(who.email)) return out_({ ok: false, error: 'token' });
  var P = cmpRows_(CMP_PLAYERS, CMP_PLAYERS_HEADER), sh = SpreadsheetApp.getActive().getSheetByName(ROSTER), shown = {};
  if (sh && sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, 4).getValues().forEach(function (r) { var e = String(r[0]).trim().toLowerCase(); if (e && !shown[e]) shown[e] = String(r[3]).trim(); });
  var PM = cmpPlayersMap_(P), C = cmpMatches_(), pr = cmpPeriod_('week'), pm = cmpPeriod_('month'), pw = cmpPoints_(PM, pr[0], pr[1], C.list), pmo = cmpPoints_(PM, pm[0], pm[1], C.list);
  var nm = function (e) { return (shown[e] || e.split('@')[0]) + (PM[e] ? ' (' + PM[e].nick + ')' : ''); };
  var players = P.rows.map(function (r, i) { var e = String(r[0]).toLowerCase(); return { row: i, name: shown[e] || e.split('@')[0], cls: String(r[1]), nick: String(r[2]), joined: cmpDay_(r[3]), left: cmpDay_(r[4]), byTeacher: String(r[5]), noInvites: String(r[6] || '') === 'ne',
    duels: C.list.filter(function (o) { return o.players.some(function (p) { return p.email === e; }); }).length, week: pw[e] || 0, month: pmo[e] || 0 }; });
  return out_({ ok: true, on: cmpOn_(), players: players, duels: C.list.slice().reverse().slice(0, 60).map(function (o) {
    return { id: o.id, created: o.created, creator: o.teacher ? '👩‍🏫 Teacher' : nm(o.creator), byTeacher: o.teacher, deadline: String(o.deadline), title: o.title, kind: o.kind, status: o.status,
      players: (o.status === 'done' ? o.ranking.concat(o.players.filter(function (p) { return p.state !== 'played'; })) : o.players).map(function (p) {
        return { name: nm(p.email), state: p.state, score: p.score, place: o.status === 'done' ? p.place || 0 : 0 }; }) }; }) });
}
// d.on true/false | d.row + d.nick (change) | d.row + d.remove
function cmpAdminSetReply_(d) {
  var who = verify_(d.token); if (!who || !isTeacher_(who.email)) return out_({ ok: false, error: 'token' });
  if (d.on != null) { PropertiesService.getScriptProperties().setProperty('CMP_ON', d.on ? '1' : '0'); return out_({ ok: true, on: !!d.on }); }
  var P = cmpRows_(CMP_PLAYERS, CMP_PLAYERS_HEADER), i = Number(d.row); if (!(i >= 0 && i < P.rows.length)) return out_({ ok: false, error: 'notfound' });
  var today = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd');
  if (d.remove) { P.sh.getRange(i + 2, 5, 1, 2).setValues([[today, 'odstranil ' + today]]); return out_({ ok: true }); }
  var nick = cmpNickOk_(d.nick); if (!nick) return out_({ ok: false, error: 'nick' });
  if (P.rows.some(function (r, k) { return !r[4] && k !== i && String(r[2]).toLowerCase() === nick.toLowerCase(); })) return out_({ ok: false, error: 'taken' });
  P.sh.getRange(i + 2, 3).setValue(nick); P.sh.getRange(i + 2, 6).setValue('vzdevek ' + today); return out_({ ok: true, nick: nick });
}

// health check part
// Questionnaire results for team/rezultati/ (decision of the teacher, 11 Nov 2026: real answers, live while the questionnaire runs).
// Reads the separate survey Sheet (script property SURVEY_SHEET_ID, tab Vprasalnik, written by the form trigger of the project
// "Vprašalnik – samouravnavanje učenja") and never copies it. One answer set per pupil and round; the last submission counts
// (key: school e-mail in 2nd/3rd VIO, name + class in 1st VIO). Submissions from accounts on the access list or in TEACHER_EMAILS
// (staff trying the forms) are left out. Sent: triad, class and the coded answers of the statements, the strategy grid S5, N7 and
// the 1st VIO strategy choices S1 (as S1_<option code> = 1, with the option texts in s1).
// Who sees what (docs/razvojna-skupina/ANALIZA-PRIMER.md, built 16 Nov 2026): role skupina always; the other roles only once the
// switch rezultati_odprti in RS_Nastavitve names them (the teacher opens it after the questionnaire closes).
//   skupina:   everything; every pupil with a name (part 6, pupil progress)
//   razrednik: whole school by triad; classes and names only for the own class(es)
//   ravnatelj: whole school and every class, no names
//   ucitelj:   whole school by triad only (the class is not sent)
// A name is sent only where the viewer may see it: the pupil's name (1st VIO) or, in 2nd/3rd VIO, the name made from the school
// e-mail. Never the e-mail itself.
var RS_RES_CODES = /^(N\d|D\d|S0|S3|M\d|R\d|P1)$/;
function rsResultsView_(d) {
  var who = verify_(d.token); if (!who) return { error: 'token' };
  var me = rsWho_(who.email);
  var meEmail = String(who.email).toLowerCase();
  if (!me.roles.length) return { error: 'access' };
  var open = rsSettings_().rezultati_odprti.toLowerCase().split(/[\s,;]+/).filter(String);
  var has = function (r) { return me.roles.indexOf(r) >= 0 && (r === 'skupina' || open.indexOf(r) >= 0 || open.indexOf('vsi') >= 0); };
  var v = { team: has('skupina'), principal: has('ravnatelj'), own: has('razrednik') ? me.classes.slice() : [], teacher: has('ucitelj') };
  if (!v.team && !v.principal && !v.own.length && !v.teacher) return { error: 'closed' };
  v.allClasses = v.team || v.principal;
  v.email = meEmail;
  return v;
}
// {g: {email: {p1: {JEZ: 4.25, …, vsi: 4.1}, p2: …, konec: …}}, size: {class: pupils}, imported, periods} for one school year
var RS_PERIODS = { '1. obdobje': 'p1', '2. obdobje': 'p2', 'konec leta': 'konec' };
function rsGrades_(book, year) {
  var res = { g: {}, size: {}, imported: '', periods: [] }, last = 0, acc = {};
  var oc = book.getSheetByName('Ocene'), vs = book.getSheetByName('Velikost razredov');
  if (vs && vs.getLastRow() > 1) vs.getRange(2, 1, vs.getLastRow() - 1, 3).getValues().forEach(function (r) {
    if (String(r[0]).trim() === year && Number(r[2]) > 0) res.size[String(r[1]).trim().toUpperCase()] = Number(r[2]);
  });
  if (oc && oc.getLastRow() > 1) oc.getRange(2, 1, oc.getLastRow() - 1, 11).getValues().forEach(function (r) {
    if (String(r[0]).trim() !== year) return;
    var per = RS_PERIODS[String(r[1]).trim()], e = String(r[4]).trim().toLowerCase(), grp = String(r[6]).trim(), avg = Number(r[9]);
    if (!per || !e || !grp || !(avg >= 1 && avg <= 5)) return;
    var a = (acc[e] = acc[e] || {}), q = (a[per] = a[per] || {});
    (q[grp] = q[grp] || []).push(avg); (q.vsi = q.vsi || []).push(avg);
    if (res.periods.indexOf(per) < 0) res.periods.push(per);
    var t = r[10] instanceof Date ? r[10].getTime() : 0; if (t > last) last = t;
  });
  var mean = function (xs) { return Math.round(xs.reduce(function (s, x) { return s + x; }, 0) / xs.length * 100) / 100; };
  Object.keys(acc).forEach(function (e) {
    var o = res.g[e] = {};
    Object.keys(acc[e]).forEach(function (per) { var q = o[per] = {}; Object.keys(acc[e][per]).forEach(function (grp) { q[grp] = mean(acc[e][per][grp]); }); });
  });
  if (last) res.imported = Utilities.formatDate(new Date(last), TZ, 'd. M. yyyy');
  return res;
}
function rsNameFromEmail_(e) {
  return String(e).split('@')[0].split(/[._]+/).filter(String).map(function (w) { return w.charAt(0).toUpperCase() + w.slice(1); }).join(' ');
}
function rsResultsReply_(d) {
  var view = rsResultsView_(d); if (view.error) return out_({ ok: false, error: view.error });
  rsVisit_(view.email, d.page === 'zbor' ? 'zbor' : 'results'); delete view.email;
  var id = PropertiesService.getScriptProperties().getProperty('SURVEY_SHEET_ID'), book = null;
  try { book = id ? SpreadsheetApp.openById(id) : null; } catch (e) {}
  var sh = book && book.getSheetByName('Vprasalnik');
  if (!sh) return out_({ ok: false, error: 'nosheet' });
  var vals = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, 12).getValues() : [];
  var staff = {}; rsAccessRows_().forEach(function (r) { staff[r.email] = 1; });
  var year = ''; vals.forEach(function (r) { var y = String(r[1]).trim(); if (/^\d{4}-\d{2}$/.test(y) && y > year) year = y; });
  var subs = {}, order = [], s1 = {};
  vals.forEach(function (r) {
    if (String(r[1]).trim() !== year) return;
    var sid = String(r[8]), s = subs[sid];
    if (!s) {
      s = subs[sid] = { t: (r[0] instanceof Date ? r[0] : new Date(r[0])).getTime() || 0, k: String(r[2]).trim(), v: Number(r[3]),
        email: String(r[4]).trim().toLowerCase(), name: String(r[5]).trim().toLowerCase().replace(/\s+/g, ' '),
        c: String(r[7]).trim().toUpperCase().replace(/\s+/g, ''), a: {}, nm: String(r[5]).trim().replace(/\s+/g, ' ') };
      order.push(sid);
    }
    var code = String(r[9]).trim(), val = Number(r[10]);
    if (code === 'S1') {                                   // 1st VIO strategy choices: the value is the option code (ST02 … or S1g)
      var oc = String(r[10]).trim();
      if (/^(ST\d{2}|S1[a-z])$/.test(oc)) { s.a['S1_' + oc] = 1; if (!s1[oc]) s1[oc] = String(r[11]).trim().slice(0, 80); }
      return;
    }
    if (!val) return;
    if (/^S5\.ST\d{2}$/.test(code)) s.a['S5_' + code.slice(3)] = val;
    else if (RS_RES_CODES.test(code)) s.a[code] = val;
  });
  var pupils = {}, repeats = 0, left = 0, last = 0;
  order.forEach(function (sid) {
    var s = subs[sid];
    if (s.email && (staff[s.email] || isTeacher_(s.email))) { left++; return; }
    if (s.t > last) last = s.t;
    var key = s.v > 1 && s.email ? s.email : s.v + '|' + s.name + '|' + s.c;
    if (s.v === 1 && !s.name) key = sid;
    var p = pupils[key] || (pupils[key] = { v: s.v, c: s.c, r: {}, t: {} });
    if (p.r[s.k]) { repeats++; if (p.t[s.k] > s.t) return; }
    p.r[s.k] = s.a; p.t[s.k] = s.t;
    if (!p.tc || s.t >= p.tc) { p.v = s.v; p.c = s.c; p.tc = s.t; p.n = s.nm || (s.email ? rsNameFromEmail_(s.email) : ''); }   // class and name of the latest submission
  });
  // grades (18 Nov 2026, GRADES-IMPORT-PLAN.md): hidden tab Ocene, written by uvoziOcene of the questionnaire script; only
  // 2nd/3rd VIO pupils who answered, compulsory subjects. Sent per pupil: the mean grade per subject group and period (mean of the
  // subject means; vsi = all subjects), never single marks or subjects. Team, principal and the own class teacher; teachers none.
  var gr = rsGrades_(book, year), canG = view.team || view.principal || view.own.length;
  var list = Object.keys(pupils).map(function (k) {
    var p = pupils[k], mine = view.own.indexOf(p.c) >= 0, o = { v: p.v, c: view.allClasses || mine ? p.c : '', r: p.r };
    if ((view.team || mine) && p.n) o.n = p.n;
    if (p.v > 1 && gr.g[k] && (view.team || view.principal || mine)) o.g = gr.g[k];
    return o;
  });
  // class sizes from the grades export (counts only): every class for team and principal, the own class for a class teacher,
  // triad totals for everyone who sees the page
  var sizes = { tri: {}, cls: {} };
  Object.keys(gr.size).forEach(function (c) {
    var t = Math.ceil(Number(c.charAt(0)) / 3); sizes.tri[t] = (sizes.tri[t] || 0) + gr.size[c];
    if (view.allClasses || view.own.indexOf(c) >= 0) sizes.cls[c] = gr.size[c];
  });
  list.sort(function (a, b) { return a.c < b.c ? -1 : a.c > b.c ? 1 : 0; });   // by class only: the order says nothing about who is who
  return out_({ ok: true, year: year, pupils: list, s1: s1, submissions: order.length, repeats: repeats, staff: left, sizes: sizes,
                grades: canG && gr.imported ? { imported: gr.imported, periods: gr.periods } : null,
                view: { team: view.team, principal: view.principal, own: view.own, teacher: view.teacher, allClasses: view.allClasses },
                last: last ? Utilities.formatDate(new Date(last), TZ, 'd. M. yyyy, HH:mm') : '' });
}

// Meetings of the self-evaluation group SZS (decision of the teacher, 13 Nov 2026): team/sestanki/, role szs only (and the admin).
// Hidden tab RS_Sestanki, one row per meeting: date, short topic, who was there (SZS members by name, ticked on the page), guests,
// duration in minutes. Every SZS member adds, edits and deletes any entry; who wrote or changed a row and when is kept in the row.
// No pupil data.
var RS_MEET = 'RS_Sestanki', RS_MEET_HEADER = ['ID', 'Datum', 'Tema', 'Prisotni', 'Gostje', 'Trajanje (min)', 'Vpisal', 'Vpisano', 'Spremenil', 'Spremenjeno'];
function rsSzs_(d) {
  var who = verify_(d.token); if (!who) return { error: 'token' };
  var me = rsWho_(who.email); if (me.roles.indexOf('szs') < 0) return { error: 'access' };
  me.email = String(who.email).toLowerCase(); me.name = me.name || [who.first, who.last].filter(String).join(' ') || me.email; return me;
}
function rsSzsMembers_() {
  var seen = {}, out = [];
  rsAccessRows_().forEach(function (r) { if (r.role === 'szs' && !seen[r.email]) { seen[r.email] = 1; out.push(r.name || r.email); } });
  return out.sort(function (a, b) { return a.localeCompare(b, 'sl'); });
}
function rsMeetList_() {
  var sh = SpreadsheetApp.getActive().getSheetByName(RS_MEET); if (!sh || sh.getLastRow() < 2) return [];
  // the Sheet may turn "2026-11-13" into a date value: always send dates and times back as text
  var txt = function (v, f) { return v instanceof Date ? Utilities.formatDate(v, TZ, f) : String(v); };
  return sh.getRange(2, 1, sh.getLastRow() - 1, RS_MEET_HEADER.length).getValues().filter(function (r) { return String(r[0]); }).map(function (r) {
    return { id: String(r[0]), date: txt(r[1], 'yyyy-MM-dd'), topic: String(r[2]), present: String(r[3]).split(/\s*;\s*/).filter(String), guests: String(r[4]),
             min: Number(r[5]) || 0, by: String(r[6]), at: txt(r[7], 'yyyy-MM-dd HH:mm'), chBy: String(r[8]), chAt: txt(r[9], 'yyyy-MM-dd HH:mm') };
  }).sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; });
}
function rsMeetReply_(d) {
  var me = rsSzs_(d); if (me.error) return out_({ ok: false, error: me.error });
  rsVisit_(me.email, 'meet');
  return out_({ ok: true, name: me.name, members: rsSzsMembers_(), meetings: rsMeetList_() });
}
function rsMeetSaveReply_(d) {
  var me = rsSzs_(d); if (me.error) return out_({ ok: false, error: me.error });
  var m = d.m || {}, date = String(m.date || ''), topic = String(m.topic || '').trim(), min = Math.round(Number(m.min));
  var present = (Array.isArray(m.present) ? m.present : []).map(function (x) { return clip_(String(x).replace(/;/g, ','), 80); }).filter(String);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !topic || !(min > 0 && min <= 600)) return out_({ ok: false, error: 'data' });
  var now = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm'), sh = rsSheet_(RS_MEET, RS_MEET_HEADER), lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var id = String(m.id || ''), row = 0;
    if (id && sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues().forEach(function (r, i) { if (String(r[0]) === id) row = i + 2; });
    if (id && !row) return out_({ ok: false, error: 'notfound' });
    var vals = [date, clip_(topic, 500), present.join('; '), clip_(String(m.guests || '').trim(), 200), min];
    if (row) sh.getRange(row, 2, 1, 5).setValues([vals]).offset(0, 7, 1, 2).setValues([[me.name, now]]);
    else sh.appendRow(['M-' + Utilities.formatDate(new Date(), TZ, 'yyyyMMddHHmmss') + '-' + Math.random().toString(36).slice(2, 6)].concat(vals, [me.name, now, '', '']));
  } finally { lock.releaseLock(); }
  return out_({ ok: true, meetings: rsMeetList_() });
}
function rsMeetDeleteReply_(d) {
  var me = rsSzs_(d); if (me.error) return out_({ ok: false, error: me.error });
  var sh = SpreadsheetApp.getActive().getSheetByName(RS_MEET), id = String(d.id || '');
  if (!sh || sh.getLastRow() < 2 || !id) return out_({ ok: false, error: 'notfound' });
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var ids = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues(), row = 0;
    ids.forEach(function (r, i) { if (String(r[0]) === id) row = i + 2; });
    if (!row) return out_({ ok: false, error: 'notfound' });
    sh.deleteRow(row);
  } finally { lock.releaseLock(); }
  return out_({ ok: true, meetings: rsMeetList_() });
}

function hcTeam_(add) {
  var ss = SpreadsheetApp.getActive(), rows = rsAccessRows_(), by = {};
  var sid = PropertiesService.getScriptProperties().getProperty('SURVEY_SHEET_ID'), sb = null;
  try { sb = sid ? SpreadsheetApp.openById(sid) : null; } catch (e) {}
  var sv = sb && sb.getSheetByName('Vprasalnik');
  add(sv ? 'ok' : sid ? 'bad' : 'warn', sv ? 'Questionnaire results: the survey Sheet opens (' + Math.max(0, sv.getLastRow() - 1) + ' answer rows in its tab Vprasalnik).'
    : sid ? 'SURVEY_SHEET_ID is set, but the survey Sheet (or its tab Vprasalnik) cannot be opened: team/rezultati/ shows no data.'
    : 'Questionnaire results: script property SURVEY_SHEET_ID is not set, so team/rezultati/ shows no data.');
  rows.forEach(function (r) { by[r.role] = (by[r.role] || 0) + 1; });
  if (!ss.getSheetByName(RS_ACCESS)) add('warn', 'No access list yet (tab ' + RS_ACCESS + '): open team/dostop/ with the teacher account and add the people.');
  else add(rows.length ? 'ok' : 'warn', 'Access list: ' + (rows.length ? RS_ROLES.map(function (k) { return k + ' ' + (by[k] || 0); }).join(', ') : 'empty') + ' (plus the account(s) in TEACHER_EMAILS as the team).');
  var s = rsSettings_(), empty = RS_SETTING_KEYS.filter(function (k) { return !s[k[0]] && RS_OPTIONAL_SETTINGS.indexOf(k[0]) < 0; }).map(function (k) { return k[0]; });
  add(empty.length ? 'warn' : 'ok', empty.length ? 'Settings without a value (team/dostop/ > Povezave in datumi): ' + empty.join(', ') + '.' : 'All links and dates of the section are filled in.');
  var g = ss.getSheetByName(RS_GUIDE);
  add(g && g.getLastRow() > 2 ? 'ok' : 'warn', g && g.getLastRow() > 2 ? 'The guide text is in the tab ' + RS_GUIDE + '.' : 'The guide text is missing: menu English hub > Development team: import the guide.');
  var p = rsPickData_(), pc = Object.keys(p.rows).length, pr = Object.keys(p.rows).filter(function (k) { return p.rows[k].ok; }).length;
  add(pc && p.types.length ? (pr === pc ? 'ok' : 'warn') : 'warn', !pc ? 'The strategy picker (team/izbira/) has no data yet (tab ' + RS_PICK + ').'
    : 'Strategy picker: ' + pc + ' strategies, ' + p.types.length + ' types of content; reviewed by the team: ' + pr + ' of ' + pc + ' (column Pregledano = da).');
  var obsId = PropertiesService.getScriptProperties().getProperty('OBS_SHEET_ID'), ob = obsBook_(false), os = ob && ob.getSheetByName('Opazovanja');
  add(!obsId ? 'ok' : os ? 'ok' : 'bad', !obsId ? 'Observation sheet: no observations yet (the Sheet "Samouravnavanje – opazovanja" is created with the first one).'
    : os ? 'Observation sheet: ' + Math.max(0, os.getLastRow() - 1) + ' observations in "' + ob.getName() + '"; classes in its tab Razredi: ' + obsClasses_(ob).join(', ') + '.'
    : 'Observation sheet: OBS_SHEET_ID is set but the Sheet (or its tab Opazovanja) cannot be opened.');
  var pages = ['team/index.html', 'team/dostop/index.html', 'team/strategije/index.html', 'team/izbira/index.html', 'team/izbira/pregled/index.html', 'team/rezultati/index.html', 'team/opazovanje/index.html', 'team/sestanki/index.html'];
  var res = UrlFetchApp.fetchAll(pages.map(function (p) { return { url: SITE_BASE + p + '?check=' + Date.now(), muteHttpExceptions: true }; }));
  var bad = pages.filter(function (p, i) { return res[i].getResponseCode() !== 200; });
  add(bad.length ? 'bad' : 'ok', bad.length ? 'Pages of the section not found on GitHub Pages: ' + bad.join(', ') + '.' : 'The section pages (team/) are on GitHub Pages.');
}

// ---------------------------------------------------------------- Gradebook "Redovalnica" (docs/GRADEBOOK-PLAN.md, 24 Nov 2026)
// The teacher's personal working gradebook for English: written tests by points (per part), retakes, oral grades with topic and
// questions, an overview per class and period, a pupil's grades from earlier school years. Teacher only (TEACHER_EMAILS).
// eAsistent stays the official record. Data in a SEPARATE private Sheet "Redovalnica – angleščina" (script property GRADEBOOK_SHEET_ID,
// created on the first save), never in the Results Sheet; DATA-PROTECTION.md describes it. Pupils: name and class from the Roster tab;
// the key across school years is nameKey_(name). No e-mails. Every cell is text (dates 'yyyy-MM-dd'), so the Sheet never turns
// anything into a date or number on its own.
// 'Učenci (JSON)': the name keys of the pupils who write the test (24 Nov 2026, the teacher chooses them individually); empty = the whole class
// 'Vrsta' (24 Nov 2026): '' = written test by points; otherwise a grade given directly, without points: projekt, predstavitev,
// domača naloga, branje, drugo (the teacher's "other grades")
var GB_TESTS = ['ID', 'Šolsko leto', 'Razred', 'Datum', 'Obdobje', 'Naslov', 'Deli (JSON)', 'Meje 5/4/3/2 (%)', 'Skupaj točk', 'Skupini A/B', 'Opomba', 'Ustvarjeno', 'Spremenjeno', 'Učenci (JSON)', 'Vrsta'];
var GB_KINDS = ['projekt', 'predstavitev', 'domača naloga', 'branje', 'drugo'];
var GB_POINTS = ['Test ID', 'Šolsko leto', 'Razred', 'Ključ', 'Učenec', 'Poskus', 'Datum poskusa', 'Stanje', 'Skupina', 'Točke (JSON)', 'Skupaj', 'Odstotek', 'Ocena', 'Spremenjeno', 'eAsistent'];
var GB_ORAL = ['ID', 'Šolsko leto', 'Razred', 'Obdobje', 'Datum', 'Ključ', 'Učenec', 'Ocena', 'Tema', 'Vprašanja', 'Opomba', 'Spremenjeno', 'eAsistent'];
// 'eAsistent' (27 Nov 2026, wish of the teacher): 'da' = this grade is already entered in eAsistent. Kept when a row is saved again with the
// same grade; cleared when the grade changes (new points, other limits, another oral grade), so it has to be entered in eAsistent again.
function gbHead_(sh, header) { if (sh && String(sh.getRange(1, header.length).getValue()) !== header[header.length - 1]) sh.getRange(1, 1, 1, header.length).setValues([header]).setFontWeight('bold'); }
var GB_PERIODS = ['Šolsko leto', 'Obdobje', 'Od', 'Do'];
var GB_PERIODS_DEFAULT = [['2026-27', '1', '2026-09-01', '2027-01-31'], ['2026-27', '2', '2027-02-01', '2027-06-24']];   // decision of the teacher, 24 Nov 2026

function gbBook_(create) {
  var p = PropertiesService.getScriptProperties(), id = p.getProperty('GRADEBOOK_SHEET_ID');
  if (id) { try { return SpreadsheetApp.openById(id); } catch (e) { if (!create) return null; } }
  if (!create) return null;
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    id = p.getProperty('GRADEBOOK_SHEET_ID');
    if (id) { try { return SpreadsheetApp.openById(id); } catch (e) {} }
    var ss = SpreadsheetApp.create('Redovalnica – angleščina');
    var first = ss.getSheets()[0].setName('Testi');
    [[first, GB_TESTS], [ss.insertSheet('Tockovanje'), GB_POINTS], [ss.insertSheet('Ustno'), GB_ORAL], [ss.insertSheet('Obdobja'), GB_PERIODS]].forEach(function (x) {
      x[0].getRange('A:Z').setNumberFormat('@'); x[0].appendRow(x[1]); x[0].setFrozenRows(1); x[0].getRange(1, 1, 1, x[1].length).setFontWeight('bold');
    });
    ss.getSheetByName('Obdobja').getRange(2, 1, GB_PERIODS_DEFAULT.length, 4).setValues(GB_PERIODS_DEFAULT);
    p.setProperty('GRADEBOOK_SHEET_ID', ss.getId());
    return ss;
  } finally { lock.releaseLock(); }
}
function gbRows_(ss, tab, width) {
  var sh = ss && ss.getSheetByName(tab);
  return sh && sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, width).getValues().map(function (r) { return r.map(function (v) { return v instanceof Date ? Utilities.formatDate(v, TZ, 'yyyy-MM-dd') : String(v); }); }) : [];
}
function gbTeacher_(d) { var who = verify_(d.token); return who && isTeacher_(who.email) ? who : null; }
function gbPeriods_(ss) {
  var rows = ss ? gbRows_(ss, 'Obdobja', 4) : GB_PERIODS_DEFAULT;
  return rows.filter(function (r) { return r[0] && r[2] && r[3]; }).map(function (r) { return { year: r[0], p: r[1], from: r[2], to: r[3] }; });
}
function gbPeriodOf_(periods, year, date) {
  var hit = periods.filter(function (x) { return x.year === year && date >= x.from && date <= x.to; })[0];
  return hit ? hit.p : '';
}
// grade from points exactly like the grade table printed by tests/: limit = ceil(% / 100 × total)
function gbGrade_(total, max, th) {
  if (!(max > 0)) return '';
  var lim = function (p) { return Math.ceil(p / 100 * max - 1e-9); };
  return total >= lim(th[0]) ? 5 : total >= lim(th[1]) ? 4 : total >= lim(th[2]) ? 3 : total >= lim(th[3]) ? 2 : 1;
}
function gbText_(v, n) { return String(v == null ? '' : v).replace(/[\u0000-\u001f]+/g, ' ').trim().slice(0, n); }
function gbDate_(v) { var s = String(v || '').slice(0, 10); return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd'); }

// classes and pupils of every school year in the Roster (names only), the periods and the gradebook's school years
function gbInitReply_(d) {
  if (!gbTeacher_(d)) return out_({ ok: false, error: 'token' });
  var sh = SpreadsheetApp.getActive().getSheetByName(ROSTER), years = {}, cur = schoolYear_(new Date());
  if (sh && sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, Math.max(6, Math.min(8, sh.getLastColumn()))).getValues().forEach(function (r) {
    if (catOf_(r[7]) === 'test') return;
    var y = String(r[1]).trim(), cls = String(r[2]).trim(), name = String(r[3]).trim(), shown = String(r[5] || '').trim();
    if (!/^\d{4}-\d{2}$/.test(y) || !cls || !name) return;
    var c = ((years[y] = years[y] || {})[cls] = years[y][cls] || []);
    c.push({ k: nameKey_(name), n: shown || name });
  });
  var groups = groupsAll_(true, Object.keys(years));
  Object.keys(groups).forEach(function (y) {
    if (!years[y]) { delete groups[y]; return; }
    Object.keys(groups[y]).forEach(function (g) {
      if (years[y][g]) { delete groups[y][g]; return; }              // a group may not have the name of a real class
      var all = []; groups[y][g].forEach(function (c) { (years[y][c] || []).forEach(function (p) { all.push({ k: p.k, n: p.n, c: c }); }); });
      if (all.length) years[y][g] = all; else delete groups[y][g];
    });
  });
  Object.keys(years).forEach(function (y) { Object.keys(years[y]).forEach(function (c) { years[y][c].sort(function (a, b) { return a.n.localeCompare(b.n, 'sl'); }); }); });
  var ss = gbBook_(false);
  return out_({ ok: true, current: cur, roster: years, groups: groups, periods: gbPeriods_(ss), ready: !!ss });
}
// everything of one class in one school year: tests with their point rows, oral grades
// allClasses (action gbyear, 24 Nov 2026): every class of the school year, for the overview with filters
function gbClassReply_(d, allClasses) {
  if (!gbTeacher_(d)) return out_({ ok: false, error: 'token' });
  var ss = gbBook_(false), y = String(d.year || ''), c = String(d.cls || '');
  if (!ss) return out_({ ok: true, tests: [], oral: [] });
  // a group (9.BC) also gets what was entered under its classes (9.B, 9.C), and a class also gets its groups' work, so nothing is
  // entered twice (2 Dec 2026); the page edits such an item only where it was entered
  var G = groupsOf_(y, false), rel = [c];
  if (G[c]) rel = rel.concat(G[c]); else Object.keys(G).forEach(function (g) { if (G[g].indexOf(c.toUpperCase()) >= 0) rel.push(g); });
  var mine = function (cl) { return allClasses || rel.indexOf(cl) >= 0; };
  var tests = gbRows_(ss, 'Testi', GB_TESTS.length).filter(function (r) { return r[1] === y && mine(r[2]); }).map(gbTestObj_);
  var ids = {}; tests.forEach(function (t) { ids[t.id] = t; t.rows = []; });
  gbRows_(ss, 'Tockovanje', GB_POINTS.length).forEach(function (r) { if (ids[r[0]]) ids[r[0]].rows.push(gbPointObj_(r)); });
  var oral = gbRows_(ss, 'Ustno', GB_ORAL.length).filter(function (r) { return r[1] === y && mine(r[2]); }).map(gbOralObj_);
  return out_({ ok: true, tests: tests, oral: oral });
}
function gbTestObj_(r) {
  var parts = []; try { parts = JSON.parse(r[6]); } catch (e) {}
  var who = []; try { who = r[13] ? JSON.parse(r[13]) : []; } catch (e) {}
  return { id: r[0], year: r[1], cls: r[2], date: r[3], period: r[4], title: r[5], parts: parts, th: String(r[7]).split('/').map(Number), max: Number(r[8]), groups: r[9] === 'da', note: r[10], pupils: who, kind: r[14] || '' };
}
function gbPointObj_(r) {
  var pts = []; try { pts = JSON.parse(r[9]); } catch (e) {}
  return { k: r[3], n: r[4], att: Number(r[5]) || 1, date: r[6], status: r[7], grp: r[8], pts: pts, total: r[10] === '' ? null : Number(r[10]), pct: r[11] === '' ? null : Number(r[11]), grade: r[12] === '' ? null : Number(r[12]), ea: r[14] === 'da' };
}
function gbOralObj_(r) { return { id: r[0], year: r[1], cls: r[2], period: r[3], date: r[4], k: r[5], n: r[6], grade: Number(r[7]), topic: r[8], q: r[9], note: r[10], ea: r[12] === 'da' }; }

// new or changed test: {test: {id?, year, cls, date, title, parts: [{n, m}], th: [g5, g4, g3, g2], groups, note}}
function gbTestSaveReply_(d) {
  if (!gbTeacher_(d)) return out_({ ok: false, error: 'token' });
  var t = d.test || {}, parts = (t.parts || []).map(function (x) { return { n: gbText_(x.n, 40), m: Math.max(0, Math.min(500, Number(x.m) || 0)) }; }).filter(function (x) { return x.n && x.m > 0; }).slice(0, 20);
  var th = (t.th || [90, 80, 65, 40]).map(Number), kind = GB_KINDS.indexOf(t.kind) >= 0 ? t.kind : '';
  if (kind) parts = [];                                              // an "other grade" has no parts and no points
  if (!t.year || !t.cls || !gbText_(t.title, 120) || (!kind && !parts.length) || th.length !== 4 || th.some(function (x) { return !(x > 0 && x <= 100); })) return out_({ ok: false, error: 'data' });
  var ss = gbBook_(true), sh = ss.getSheetByName('Testi'), now = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm'), date = gbDate_(t.date);
  var max = parts.reduce(function (s, x) { return s + x.m; }, 0), per = gbPeriodOf_(gbPeriods_(ss), String(t.year), date);
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var rows = gbRows_(ss, 'Testi', GB_TESTS.length), idx = -1;
    if (t.id) rows.forEach(function (r, i) { if (r[0] === String(t.id)) idx = i; });
    var id = idx >= 0 ? String(t.id) : Utilities.getUuid().slice(0, 8);
    var who = (t.pupils || []).map(function (k) { return gbText_(k, 120); }).filter(String).slice(0, 200);
    var row = [id, String(t.year), String(t.cls), date, per, gbText_(t.title, 120), JSON.stringify(parts), th.join('/'), String(max), t.groups ? 'da' : 'ne', gbText_(t.note, 300), idx >= 0 ? rows[idx][11] : now, now, who.length ? JSON.stringify(who) : '', kind];
    if (sh.getLastColumn() < GB_TESTS.length) sh.getRange(1, 1, 1, GB_TESTS.length).setValues([GB_TESTS]);   // a Sheet made before these columns existed
    if (idx >= 0) sh.getRange(idx + 2, 1, 1, row.length).setValues([row]); else sh.appendRow(row);
    if (idx >= 0 && !kind) gbRegrade_(ss, id, parts, max, th);              // parts or limits changed: totals and grades follow
    return out_({ ok: true, id: id });
  } finally { lock.releaseLock(); }
}
function gbRegrade_(ss, id, parts, max, th) {
  var sh = ss.getSheetByName('Tockovanje'), rows = gbRows_(ss, 'Tockovanje', GB_POINTS.length);
  rows.forEach(function (r, i) {
    if (r[0] !== id) return;
    var o = gbPointObj_(r), sum = o.pts.slice(0, parts.length).reduce(function (s, x) { return s + (Number(x) || 0); }, 0), has = o.pts.some(function (x) { return x !== '' && x != null; });
    var out = has && (!o.status || o.status === 'popravljal') ? [String(sum), String(Math.round(sum / max * 1000) / 10), String(gbGrade_(sum, max, th))] : ['', '', ''];
    sh.getRange(i + 2, 11, 1, 3).setValues([out]);
    if (o.ea && out[2] !== r[12]) sh.getRange(i + 2, 15).setValue('');
  });
}
function gbTestDeleteReply_(d) {
  if (!gbTeacher_(d)) return out_({ ok: false, error: 'token' });
  var ss = gbBook_(false); if (!ss) return out_({ ok: false, error: 'notfound' });
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    gbDeleteWhere_(ss.getSheetByName('Testi'), GB_TESTS.length, function (r) { return r[0] === String(d.id); });
    gbDeleteWhere_(ss.getSheetByName('Tockovanje'), GB_POINTS.length, function (r) { return r[0] === String(d.id); });
    return out_({ ok: true });
  } finally { lock.releaseLock(); }
}
// deletes the rows for which test(row) is true (rewrites the tab once, keeps the header)
function gbDeleteWhere_(sh, width, test) {
  if (!sh || sh.getLastRow() < 2) return 0;
  var vals = sh.getRange(2, 1, sh.getLastRow() - 1, width).getValues(), keep = vals.filter(function (r) { return !test(r.map(String)); }), n = vals.length - keep.length;
  if (!n) return 0;
  sh.getRange(2, 1, vals.length, width).clearContent();
  if (keep.length) sh.getRange(2, 1, keep.length, width).setValues(keep);
  return n;
}
// points of one test: {id, rows: [{k, n, att, date, status ('' | 'manjkal' | 'opravičen' | 'popravljal'), grp, pts: [..]}]}; replaces every row of the test
// 'popravljal' (2 Dec 2026, wish of the teacher) = the pupil failed and retook it (orally or in writing): points and grade are kept for the
// record, but the page counts that grade nowhere (not in averages, not in "not in eAsistent", not copied) – only the retake counts
function gbPointsSaveReply_(d) {
  if (!gbTeacher_(d)) return out_({ ok: false, error: 'token' });
  var ss = gbBook_(false); if (!ss) return out_({ ok: false, error: 'notfound' });
  var t = gbRows_(ss, 'Testi', GB_TESTS.length).filter(function (r) { return r[0] === String(d.id); }).map(gbTestObj_)[0];
  if (!t) return out_({ ok: false, error: 'notfound' });
  var now = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm'), old = {};
  gbRows_(ss, 'Tockovanje', GB_POINTS.length).forEach(function (r) { if (r[0] === t.id) old[r[3] + '|' + (Number(r[5]) || 1)] = r[12]; });
  var keepEa = function (x, grade) { var o = old[gbText_(x.k, 120) + '|' + Math.max(1, Math.min(5, Number(x.att) || 1))]; return x.ea && grade !== '' && (o === undefined || o === grade) ? 'da' : ''; };
  var out = (d.rows || []).slice(0, 400).map(function (x) {
    var pts = t.parts.map(function (p, i) { var v = x.pts && x.pts[i]; if (v === '' || v == null || isNaN(Number(v))) return ''; return Math.max(0, Math.min(p.m, Number(v))); });
    var status = ['manjkal', 'opravičen', 'popravljal'].indexOf(x.status) >= 0 ? x.status : '', has = pts.some(function (v) { return v !== ''; });
    if (t.kind && status === 'popravljal') status = '';            // only written tests have "retook"
    var sum = pts.reduce(function (s, v) { return s + (Number(v) || 0); }, 0), graded = has && (!status || status === 'popravljal');
    if (t.kind) {                                                    // other grade: the grade itself, no points
      var g = Number(x.grade), ok = g >= 1 && g <= 5 && !status;
      return [t.id, t.year, t.cls, gbText_(x.k, 120), gbText_(x.n, 120), String(Math.max(1, Math.min(5, Number(x.att) || 1))), gbDate_(x.date || t.date), status, '', '[]', '', '', ok ? String(g) : '', now, keepEa(x, ok ? String(g) : '')];
    }
    return [t.id, t.year, t.cls, gbText_(x.k, 120), gbText_(x.n, 120), String(Math.max(1, Math.min(5, Number(x.att) || 1))), gbDate_(x.date || t.date), status,
            /^[AB]$/.test(x.grp) ? x.grp : '', JSON.stringify(pts), graded ? String(sum) : '', graded ? String(Math.round(sum / t.max * 1000) / 10) : '',
            graded ? String(gbGrade_(sum, t.max, t.th)) : '', now, keepEa(x, graded ? String(gbGrade_(sum, t.max, t.th)) : '')];
  }).filter(function (r) { return r[3] && (r[7] || (t.kind ? r[12] !== '' : r[9] !== JSON.stringify(t.parts.map(function () { return ''; })))); });
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var sh = ss.getSheetByName('Tockovanje'); gbHead_(sh, GB_POINTS);
    gbDeleteWhere_(sh, GB_POINTS.length, function (r) { return r[0] === t.id; });
    if (out.length) sh.getRange(Math.max(2, sh.getLastRow() + 1), 1, out.length, GB_POINTS.length).setValues(out);
    return out_({ ok: true, saved: out.length });
  } finally { lock.releaseLock(); }
}
// one oral grade: {row: {id?, year, cls, date, k, n, grade, topic, q, note}}
function gbOralSaveReply_(d) {
  if (!gbTeacher_(d)) return out_({ ok: false, error: 'token' });
  var x = d.row || {}, g = Number(x.grade);
  if (!x.year || !x.cls || !x.k || !(g >= 1 && g <= 5)) return out_({ ok: false, error: 'data' });
  var ss = gbBook_(true), sh = ss.getSheetByName('Ustno'), now = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm'), date = gbDate_(x.date);
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var rows = gbRows_(ss, 'Ustno', GB_ORAL.length), idx = -1;
    if (x.id) rows.forEach(function (r, i) { if (r[0] === String(x.id)) idx = i; });
    var id = idx >= 0 ? String(x.id) : Utilities.getUuid().slice(0, 8);
    var row = [id, String(x.year), String(x.cls), gbPeriodOf_(gbPeriods_(ss), String(x.year), date), date, gbText_(x.k, 120), gbText_(x.n, 120), String(g),
               gbText_(x.topic, 120), gbText_(x.q, 600), gbText_(x.note, 300), now, idx >= 0 && rows[idx][12] === 'da' && rows[idx][7] === String(g) ? 'da' : ''];
    gbHead_(sh, GB_ORAL);
    if (idx >= 0) sh.getRange(idx + 2, 1, 1, row.length).setValues([row]); else sh.appendRow(row);
    return out_({ ok: true, id: id });
  } finally { lock.releaseLock(); }
}
// several oral grades in one go (24 Nov 2026, the teacher's "bulk" input): {year, cls, date, topic, q, rows: [{k, n, grade}]}; each pupil
// gets their own grade, the topic, questions and date are shared; notes are added later one by one ("Edit")
function gbOralBulkReply_(d) {
  if (!gbTeacher_(d)) return out_({ ok: false, error: 'token' });
  var rows = (d.rows || []).filter(function (x) { var g = Number(x.grade); return x && x.k && g >= 1 && g <= 5; }).slice(0, 60);
  if (!d.year || !d.cls || !rows.length) return out_({ ok: false, error: 'data' });
  var ss = gbBook_(true), sh = ss.getSheetByName('Ustno'), now = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm'), date = gbDate_(d.date);
  var per = gbPeriodOf_(gbPeriods_(ss), String(d.year), date), topic = gbText_(d.topic, 120), q = gbText_(d.q, 600);
  var out = rows.map(function (x) { return [Utilities.getUuid().slice(0, 8), String(d.year), String(d.cls), per, date, gbText_(x.k, 120), gbText_(x.n, 120), String(Number(x.grade)), topic, q, '', now, '']; });
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try { gbHead_(sh, GB_ORAL); sh.getRange(Math.max(2, sh.getLastRow() + 1), 1, out.length, GB_ORAL.length).setValues(out); return out_({ ok: true, saved: out.length }); }
  finally { lock.releaseLock(); }
}
function gbOralDeleteReply_(d) {
  if (!gbTeacher_(d)) return out_({ ok: false, error: 'token' });
  var ss = gbBook_(false); if (!ss) return out_({ ok: false, error: 'notfound' });
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try { return out_({ ok: true, deleted: gbDeleteWhere_(ss.getSheetByName('Ustno'), GB_ORAL.length, function (r) { return r[0] === String(d.id); }) }); }
  finally { lock.releaseLock(); }
}
// tick / untick "already in eAsistent" (27 Nov 2026): d.items = [{t: 'p', id: test ID, k: name key, att} | {t: 'o', id: oral ID}], d.on = true/false.
// Only grades that exist are ticked (a written row without a grade is skipped). One read and one write per tab.
function gbEaReply_(d) {
  if (!gbTeacher_(d)) return out_({ ok: false, error: 'token' });
  var items = (d.items || []).slice(0, 1000), on = d.on ? 'da' : '', ss = gbBook_(false); if (!ss || !items.length) return out_({ ok: false, error: 'data' });
  var P = {}, O = {}; items.forEach(function (x) { if (x && x.t === 'p') P[String(x.id) + '|' + String(x.k) + '|' + (Number(x.att) || 1)] = 1; else if (x && x.t === 'o') O[String(x.id)] = 1; });
  var lock = LockService.getScriptLock(), changed = 0; lock.waitLock(20000);
  try {
    [['Tockovanje', GB_POINTS, function (r) { return P[r[0] + '|' + r[3] + '|' + (Number(r[5]) || 1)] && r[12] !== ''; }],
     ['Ustno', GB_ORAL, function (r) { return O[r[0]]; }]].forEach(function (x) {
      var sh = ss.getSheetByName(x[0]); if (!sh || sh.getLastRow() < 2) return;
      gbHead_(sh, x[1]);
      var col = x[1].length, rows = gbRows_(ss, x[0], col), vals = rows.map(function (r) { return [r[col - 1]]; });
      rows.forEach(function (r, i) { if (x[2](r) && vals[i][0] !== on) { vals[i][0] = on; changed++; } });
      sh.getRange(2, col, vals.length, 1).setValues(vals);
    });
  } finally { lock.releaseLock(); }
  return out_({ ok: true, changed: changed });
}
// all grades of one pupil (name key) in every school year: written (test title, date, grade, attempt) and oral
function gbPupilReply_(d) {
  if (!gbTeacher_(d)) return out_({ ok: false, error: 'token' });
  var ss = gbBook_(false), k = String(d.k || ''); if (!ss || !k) return out_({ ok: true, written: [], oral: [] });
  var tests = {}; gbRows_(ss, 'Testi', GB_TESTS.length).forEach(function (r) { tests[r[0]] = gbTestObj_(r); });
  var written = gbRows_(ss, 'Tockovanje', GB_POINTS.length).filter(function (r) { return r[3] === k && tests[r[0]]; }).map(function (r) {
    var o = gbPointObj_(r), t = tests[r[0]]; return { year: t.year, cls: t.cls, period: t.period, title: t.title, kind: t.kind, date: o.date, att: o.att, status: o.status, pct: o.pct, grade: o.grade };
  });
  var oral = gbRows_(ss, 'Ustno', GB_ORAL.length).filter(function (r) { return r[5] === k; }).map(gbOralObj_);
  return out_({ ok: true, written: written, oral: oral });
}

// Sheet menu: delete one school year, or one pupil (all years) from the gradebook
function gbDeleteYear() {
  var ui = SpreadsheetApp.getUi(), ss = gbBook_(false);
  if (!ss) { ui.alert('The gradebook Sheet does not exist yet.'); return; }
  var r = ui.prompt('Gradebook: delete a school year', 'School year to delete (e.g. 2026-27). Tests, points and oral grades of that year are deleted for good.', ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return;
  var y = r.getResponseText().trim(); if (!/^\d{4}-\d{2}$/.test(y)) { ui.alert('Write the school year like 2026-27.'); return; }
  if (ui.alert('Delete every gradebook row of ' + y + '?', ui.ButtonSet.YES_NO) !== ui.Button.YES) return;
  var n = gbDeleteWhere_(ss.getSheetByName('Testi'), GB_TESTS.length, function (x) { return x[1] === y; })
        + gbDeleteWhere_(ss.getSheetByName('Tockovanje'), GB_POINTS.length, function (x) { return x[1] === y; })
        + gbDeleteWhere_(ss.getSheetByName('Ustno'), GB_ORAL.length, function (x) { return x[1] === y; });
  ui.alert('Deleted rows: ' + n + '.');
}
function gbDeletePupil() {
  var ui = SpreadsheetApp.getUi(), ss = gbBook_(false);
  if (!ss) { ui.alert('The gradebook Sheet does not exist yet.'); return; }
  var r = ui.prompt('Gradebook: delete one pupil', 'Name of the pupil as in the Roster (word order and accents do not matter). Every school year is deleted.', ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return;
  var k = nameKey_(r.getResponseText()); if (!k) return;
  if (ui.alert('Delete every gradebook row of "' + r.getResponseText().trim() + '"?', ui.ButtonSet.YES_NO) !== ui.Button.YES) return;
  var n = gbDeleteWhere_(ss.getSheetByName('Tockovanje'), GB_POINTS.length, function (x) { return x[3] === k; })
        + gbDeleteWhere_(ss.getSheetByName('Ustno'), GB_ORAL.length, function (x) { return x[5] === k; });
  ui.alert('Deleted rows: ' + n + '.');
}
