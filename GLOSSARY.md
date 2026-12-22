# Zingified

A teacher-operated classroom web app that turns routine classroom management into engaging, game-like moments shown on the classroom screen.

## Language

**Teacher**:
The only person who operates Zingified, usually from a laptop projected to the class.
_Avoid_: User, admin

**Class**:
One section or period a **Teacher** manages; a Teacher has many.
_Avoid_: Section, course, room

**Roster**:
The set of **Students** belonging to one **Class**.
_Avoid_: List, enrollment

**Student**:
A member of a **Roster**: a unique name within the **Class** plus an optional avatar. Students never operate the app.
_Avoid_: Learner, pupil, user

**Tool**:
One of the app's classroom modules, always run against the currently selected **Class**: Roster & Attendance, Name Picker, Group Maker, Timer, Leaderboard, and Lesson Hooks.
_Avoid_: Feature, page, widget

**Mode**:
One of the visual games or presentation styles a **Teacher** selects in a **Tool** (such as Name Picker or Group Maker), distinct from Group Maker's team split setting (`By # of Teams` / `By Team Size`).
_Avoid_: Skin, theme

**Projector Focus**:
A presentation toggle that hides **Teacher** controls and expands a **Tool**'s main stage for the classroom screen.
_Avoid_: Fullscreen, presentation mode

**Hook**:
A short, surprising teaser built by the **Teacher** from the day's lesson, played at the start of class and ending with the class guessing the lesson before the Teacher reveals it.
_Avoid_: Ice breaker, warm-up, energizer

**Subject**:
A curriculum subject assigned to a **Hook**; chosen from the built-in list or added by the **Teacher**.
_Avoid_: Category, topic, tag

**Point**:
A unit of recognition a **Teacher** awards to a **Student** by hand; never negative and never awarded automatically by a **Tool**.
_Avoid_: Score, XP, credit

**Leaderboard**:
The ranking of a **Class**'s **Students** by **Points** earned since its last reset.
_Avoid_: Scoreboard, ranking

**Backup**:
A file holding all of a **Teacher**'s data; importing one replaces everything.
_Avoid_: Save, snapshot, sync

**Class file**:
A file holding one **Class** with its **Roster** and history, for handing to a co-teacher; importing one adds a new Class.
_Avoid_: Share, export (alone)
