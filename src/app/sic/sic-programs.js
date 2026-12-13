/* ============================================================================================
   SIC ready-made programs + deload helpers (v0.7.0)  -  pure functions, no DOM (window.SICPROGRAMS). Needs sic-lib.js (SICLIB) first.
   - PROGRAMS: ready-made routines (a 3 / 4 / 5 day push-pull-legs family with barbell and dumbbell versions and 6 phases for the 5-day, a 3 / 4 / 5 day body-part split,
     a short novice strength routine) and a calisthenics ladder builder. Exercise names and set x rep schemes are facts; every tip is our own wording (credits: Settings > About > References).
   - deloadOf(routine): the deload week (previous week's workouts, 2 hard sets per lift, same working weights, 2 reps on the primary lifts and 4 on the accessories)
   - deloadCheck(history, now, opts): "is a deload due?" from the logged history (weeks of hard training in a row, and two failed sessions in a row)
   - deloadAssess(answers): the five-question recovery check-up
   ============================================================================================ */
(function (root) {
  'use strict';
  var L = root.SICLIB;
  if (!L) return;

  // ------------------------------------------------------------------ lifts the ladders and routines use that are not in the generator's catalog (flagged prog: the generator never picks them)
  // [name, MAIN muscle, helpers, tier, equipment, role, reps, strain]   (same notation as sic-lib.js)
  var CALI_ROWS = [
    ['Wall Push-up', 'CH:mid chest', 'SH:front delts,TR:triceps', 2, 'bw', 'hpress', '10-20', 'W1'],
    ['Incline Push-up', 'CH:mid chest', 'SH:front delts,TR:triceps', 2, 'bw', 'hpress', '8-15', 'W1 S1'],
    ['Knee Push-up', 'CH:mid chest', 'SH:front delts,TR:triceps,~abs', 2, 'bw', 'hpress', '8-15', 'W1 S1'],
    ['Archer Push-up', 'CH:mid chest', 'SH:front delts,TR:triceps,~abs', 2, 'bw', 'hpress', '4-8', 'W2 S2 E1'],
    ['Pseudo Planche Push-up', 'CH:upper chest', 'SH:front delts,TR:triceps,~abs', 2, 'bw', 'hpress', '4-8', 'W3 S3 E2'],
    ['Feet-Elevated Pike Push-up', 'SH:front delts', 'TR:triceps,CH:upper chest*.25', 2, 'bw,bench', 'vpress', '4-8', 'W2 S2 N1'],
    ['Wall Handstand Push-up', 'SH:front delts', 'TR:triceps,CH:upper chest*.25,~abs', 2, 'bw', 'vpress', '3-6', 'W3 S3 N2'],
    ['Wall Handstand Hold', 'SH:front delts', 'TR:triceps,~abs,~traps', 1, 'bw', 'vpress', '20-40s', 'W3 S2 N1'],
    ['Leg-Assisted Pull-up', 'BK:lats', 'BI:biceps,BK:mid-back', 2, 'pullup,bench', 'vpull', '6-10', 'E1 S1'],
    ['Negative Pull-up', 'BK:lats', 'BI:biceps,BK:mid-back', 2, 'pullup', 'vpull', '4-6', 'E2 S1'],
    ['Wide-Grip Pull-up', 'BK:lats', 'BI:biceps,BK:mid-back', 3, 'pullup', 'vpull', '4-8', 'E1 S2'],
    ['Archer Pull-up', 'BK:lats', 'BI:biceps,BK:mid-back', 3, 'pullup', 'vpull', '3-6', 'E2 S2 W1'],
    ['Sternum Pull-up', 'BK:lats and mid-back', 'BI:biceps,SH:rear delts', 3, 'pullup', 'vpull', '3-6', 'E2 S2 W1'],
    ['Feet-Elevated Inverted Row', 'BK:mid-back', 'BK:lats,BI:biceps,SH:rear delts', 2, 'bw', 'hrow', '6-12', 'E1 S1'],
    ['Box Pistol Squat', 'QD:quads', 'GL:glutes,~abs', 2, 'bw,bench', 'squat', '4-8', 'K2 A1 H1'],
    ['Pistol Squat', 'QD:quads', 'GL:glutes,~abs', 2, 'bw', 'squat', '3-6', 'K3 A2 H1'],
    ['Single-Leg Glute Bridge', 'GL:glutes', 'HM:hamstrings,~abs', 2, 'bw', 'hip', '8-15', 'L1'],
    ['Nordic Hamstring Curl (Negative)', 'HM:hamstrings', 'GL:glutes*.25', 2, 'bw', 'legcurl', '3-6', 'K2 L1'],
    ['Hollow Body Hold', 'AB:abs', '~hip flexors', 1, 'bw', 'abs', '20-40s', 'L1'],
    ['L-Sit', 'AB:abs', 'TR:triceps*.25,SH:front delts*.25,~hip flexors', 1, 'bw', 'abs', '10-25s', 'W3 S1'],
    ['Dragon Flag (Negative)', 'AB:abs', 'BK:lats*.25,~hip flexors', 1, 'bw,bench', 'abs', '3-6', 'L3 S1'],
    ['Frog Stand', 'SH:front delts', 'TR:triceps,~abs', 1, 'bw', 'vpress', '15-30s', 'W3 S2'],
    ['Tuck Planche Hold', 'SH:front delts', 'CH:upper chest*.25,TR:triceps,~abs', 1, 'bw', 'vpress', '8-20s', 'W3 S3 E2'],
    ['Weighted Dip', 'CH:lower chest', 'TR:triceps,SH:front delts', 3, 'dip,vest', 'ipress', '5-8', 'S3 E2 W1'],
    ['Weighted Pistol Squat', 'QD:quads', 'GL:glutes,~abs', 3, 'bw,vest', 'squat', '3-6', 'K3 A2 H1']
  ];
  L.addProgRows(CALI_ROWS);

  // ------------------------------------------------------------------ the ready-made routines
  // an exercise: 'Name|lo-hi|w'  (w = a warm-up set first)   [n = working sets, 3 unless told otherwise: 'Name|8-10|w|4']
  function ex(s) {
    var p = s.split('|'), n = +(p[3] || 3), warm = p[2] === 'w', o = { name: p[0], target: p[1] + ' Reps', warm: warm, n: n }, i;
    if (p[4] === 'f') { o.types = warm ? ['Warmup'] : []; for (i = 0; i < n; i++) o.types.push('Failure'); }          // "to failure": every working set is a Failure set
    return o;
  }
  function day(label, list) { return { label: label, ex: list.map(ex) }; }

  // --- BLS 5-day (the 5-Day Routine PDF: six phases of eight hard weeks + a deload week)
  var B5 = {
    push1: ['Barbell Bench Press|4-6|w', 'Incline Barbell Bench Press|4-6', 'Dumbbell Bench Press|4-6', 'Triceps Pushdown|6-8'],
    push2: ['Incline Barbell Bench Press|4-6|w', 'Dumbbell Bench Press|4-6', 'Incline Dumbbell Bench Press|4-6', 'Lying Triceps Extension ("Skullcrusher")|6-8'],
    push3: ['Dumbbell Bench Press|4-6|w', 'Incline Barbell Bench Press|4-6', 'Barbell Bench Press|4-6', 'Triceps Pushdown|6-8'],
    push4: ['Incline Dumbbell Bench Press|4-6|w', 'Barbell Bench Press|4-6', 'Incline Barbell Bench Press|4-6', 'Lying Triceps Extension ("Skullcrusher")|6-8'],
    pull1: ['Barbell Deadlift|4-6|w', 'One-Arm Dumbbell Row|4-6', 'Lat Pulldown (Medium-Grip)|6-8', 'Alternating Dumbbell Curl|6-8'],
    pull2: ['Barbell Deadlift|4-6|w', 'Seated Cable Row (Wide-Grip)|4-6', 'Lat Pulldown (Close-Grip)|6-8', 'Dumbbell Hammer Curl|6-8'],
    pull3: ['Barbell Deadlift|4-6|w', 'Barbell Row|4-6', 'Lat Pulldown (Medium-Grip)|6-8', 'Alternating Dumbbell Curl|6-8'],
    pull4: ['Barbell Deadlift|4-6|w', 'One-Arm Dumbbell Row|4-6', 'Lat Pulldown (Close-Grip)|6-8', 'Dumbbell Hammer Curl|6-8'],
    pull5: ['Barbell Deadlift|4-6|w', 'Seated Cable Row (Close-Grip)|4-6', 'Lat Pulldown (Medium-Grip)|6-8', 'Alternating Dumbbell Curl|6-8'],
    pull6: ['Barbell Deadlift|4-6|w', 'Barbell Row|4-6', 'Lat Pulldown (Close-Grip)|6-8', 'Dumbbell Hammer Curl|6-8'],
    upA1: ['Seated Dumbbell Press|4-6|w', 'Dumbbell Side Lateral Raise|6-8', 'Dumbbell Rear Lateral Raise|6-8', 'Seated Triceps Press|6-8'],
    upA2: ['Seated Barbell Overhead Press|4-6|w', 'Barbell Rear Delt Row|6-8', 'Dumbbell Side Lateral Raise|6-8', 'Triceps Pushdown|6-8'],
    upA3: ['Standing Barbell Overhead Press|4-6|w', 'Dumbbell Side Lateral Raise|6-8', 'Dumbbell Rear Lateral Raise|6-8', 'Seated Triceps Press|6-8'],
    upA4: ['Arnold Dumbbell Press|4-6|w', 'Machine Reverse Fly|6-8', 'Dumbbell Side Lateral Raise|6-8', 'Triceps Pushdown|6-8'],
    upA5: ['Seated Barbell Overhead Press|4-6|w', 'Dumbbell Side Lateral Raise|6-8', 'Dumbbell Rear Lateral Raise|6-8', 'Seated Triceps Press|6-8'],
    upA6: ['Standing Barbell Overhead Press|4-6|w', 'Barbell Rear Delt Row|6-8', 'Dumbbell Side Lateral Raise|6-8', 'Triceps Pushdown|6-8'],
    legs1: ['Barbell Squat|4-6|w', 'Leg Curl|6-8', 'Leg Press|4-6', 'Dumbbell Lunge (Walking or In-Place)|6-8'],
    legs2: ['Barbell Squat|4-6|w', 'Romanian Deadlift|4-6', 'Barbell Front Squat|4-6', 'Dumbbell Bulgarian Split Squat|6-8'],
    upB1: ['Close-Grip Bench Press|4-6|w', 'Chin-up|4-6', 'Seated Cable Row (Close-Grip)|6-8', 'Barbell Curl|6-8'],
    upB2: ['Dip|4-6|w', 'Pull-up|4-6', 'One-Arm Dumbbell Row|4-6', 'E-Z Bar Curl|6-8'],
    upB3: ['Close-Grip Bench Press|4-6|w', 'Chin-up|4-6', 'Seated Cable Row (Wide-Grip)|4-6', 'Barbell Curl|6-8'],
    upB4: ['Dip|4-6|w', 'Pull-up|4-6', 'Seated Cable Row (Close-Grip)|6-8', 'E-Z Bar Curl|6-8'],
    upB5: ['Close-Grip Bench Press|4-6|w', 'Chin-up|4-6', 'One-Arm Dumbbell Row|4-6', 'Barbell Curl|6-8'],
    upB6: ['Dip|4-6|w', 'Pull-up|4-6', 'Seated Cable Row (Wide-Grip)|6-8', 'E-Z Bar Curl|6-8']
  };
  var B5_PHASES = [ // [push, pull, upperA, legs, upperB]
    ['push1', 'pull1', 'upA1', 'legs1', 'upB1'], ['push2', 'pull2', 'upA2', 'legs2', 'upB2'], ['push3', 'pull3', 'upA3', 'legs1', 'upB3'],
    ['push4', 'pull4', 'upA4', 'legs2', 'upB4'], ['push1', 'pull5', 'upA5', 'legs1', 'upB5'], ['push2', 'pull6', 'upA6', 'legs2', 'upB6']
  ];
  var B5_LABELS = ['Push', 'Pull', 'Upper Body A', 'Legs', 'Upper Body B'];

  // --- 4-day and 3-day push-pull-legs (phase one)
  var BPUSH = ['Barbell Bench Press|4-6|w', 'Incline Barbell Bench Press|4-6', 'Dumbbell Bench Press|6-8', 'Triceps Pushdown|6-8'];
  var BPULL = ['Barbell Deadlift|4-6|w', 'One-Arm Dumbbell Row|4-6', 'Lat Pulldown|6-8', 'Alternating Dumbbell Curl|6-8'];
  var BLOWER = ['Barbell Squat|4-6|w', 'Leg Curl|6-8', 'Leg Press|6-8', 'Dumbbell Lunge (In-Place)|6-8'];
  var B4 = [day('Push', BPUSH), day('Pull', BPULL),
    day('Upper Body', ['Seated Dumbbell Press|4-6|w', 'Seated Cable Row (Close-Grip)|6-8', 'Close-Grip Bench Press|6-8', 'Dumbbell Rear Lateral Raise|6-8']),
    day('Lower Body', BLOWER)];
  var B3 = [day('Push', BPUSH), day('Pull', BPULL), day('Lower Body', BLOWER)];

  // --- BLS dumbbell versions
  var D5 = [
    day('Push', ['Dumbbell Bench Press|4-6|w', 'Incline Dumbbell Bench Press|4-6', 'Dip|6-8', 'Seated Triceps Press|6-8']),
    day('Pull', ['Dumbbell Deadlift|4-6|w', 'One-Arm Dumbbell Row|4-6', 'Chin-up|4-6', 'Alternating Dumbbell Curl|6-8']),
    day('Upper Body A', ['Seated Dumbbell Press|4-6|w', 'Dumbbell Side Lateral Raise|6-8', 'Dumbbell Rear Lateral Raise|6-8', 'Seated Triceps Press|6-8']),
    day('Legs', ['Dumbbell Goblet Squat|4-6|w', 'Single Leg Split Squat (Dumbbell)|4-6', 'Dumbbell Romanian Deadlift|6-8', 'Dumbbell Lunge (In-Place)|6-8']),
    day('Upper Body B', ['Close-Grip Dumbbell Bench Press|4-6|w', 'Chin-up|4-6', 'Two-Arm Dumbbell Row|6-8', 'Alternating Dumbbell Curl|6-8'])
  ];
  var D4 = [D5[0], D5[1],
    day('Upper Body', ['Seated Dumbbell Press|4-6|w', 'Two-Arm Dumbbell Row|6-8', 'Close-Grip Dumbbell Bench Press|6-8', 'Dumbbell Rear Lateral Raise|6-8']),
    day('Lower Body', ['Dumbbell Goblet Squat|4-6|w', 'Single Leg Split Squat (Dumbbell)|4-6', 'Dumbbell Romanian Deadlift|6-8', 'Dumbbell Lunge (Walking or In-Place)|6-8'])];
  var D3 = [D5[0], day('Pull', ['Dumbbell Deadlift|4-6|w', 'One-Arm Dumbbell Row|4-6', 'Chin-up|6-8', 'Alternating Dumbbell Curl|6-8']), D4[3]];

  // --- TLS (body-part split, 8-10 reps on nearly everything, a warm-up then 3 working sets)
  var CHEST = ['Flat Bench Press|8-10|w', 'Incline Bench Press|8-10', 'Incline Dumbbell Bench Press|8-10', 'Dips|8-10|n|3|f'];
  var ABS = ['Cable Crunch|15-20', "Captain's Chair Leg Raise|10-20|n|3|f", 'Air Bicycles|20-40|n|3|f'];
  var BACK = ['Barbell Deadlift|8-10|w', 'Barbell Row|8-10', 'One-Arm Dumbbell Row|8-10', 'Close-Grip Lat Pulldown|8-10'];
  var SHOULD = ['Seated Barbell Military Press|8-10|w', 'Barbell Upright Row|8-10', 'Side Lateral Raise|8-10', 'Bent-Over Rear Delt Raise|8-10'];
  var LEGS = ['Barbell Squat|8-10|w', 'Leg Press|8-10', 'Barbell Lunge|8-10', 'Romanian Deadlift|8-10'];
  var BIS = ['Alternating Dumbbell Curl|8-10|w', 'Barbell Curl|8-10'], TRIS = ['Triceps Pushdown|8-10|w', 'Seated Triceps Press|8-10'];
  function noWarm(list) { return list.map(function (s) { return s.replace('|w', ''); }); }
  var T5 = [day('Chest & Abs', CHEST.concat(ABS)), day('Back', BACK), day('Shoulders', SHOULD), day('Legs', LEGS), day('Arms', [BIS[0], TRIS[0], BIS[1], TRIS[1]])];
  var T4 = [day('Chest & Triceps', CHEST.concat(noWarm(TRIS))), day('Back & Biceps', BACK.concat(noWarm(BIS))), day('Shoulders & Abs', SHOULD.concat(ABS)), day('Legs', LEGS)];
  var T3 = [day('Chest & Triceps', CHEST.concat(noWarm(TRIS))), day('Back & Biceps', BACK.concat(noWarm(BIS))), day('Legs & Shoulders', LEGS.concat(SHOULD))];

  // --- a short novice strength program (inspired by Starting Strength: squat every session, alternate the upper-body and pulling lifts, add weight a little each time)
  var N3 = [
    day('Workout A', ['Barbell Back Squat|5-5|w', 'Barbell Bench Press|5-5', 'Barbell Deadlift|5-5|n|1']),
    day('Workout B', ['Barbell Back Squat|5-5|w', 'Standing Barbell Overhead Press|5-5', 'Chin-up|5-8']),
    day('Workout A', ['Barbell Back Squat|5-5|w', 'Barbell Bench Press|5-5', 'Barbell Deadlift|5-5|n|1'])
  ];

  // ------------------------------------------------------------------ the list the Ready-made routines screen shows
  var PROGRAMS = [
    { id: 'bls5', name: 'Bigger Leaner Stronger: 5-day', days: 5, phases: 6, level: 'Beginner to advanced', gear: 'Barbell, dumbbells, cable and machines', src: 'Bigger Leaner Stronger (4th ed. + the 5-Day Routine PDF)', weekdays: L.PRESET[5],
      blurb: 'Push, Pull, Upper A, Legs, Upper B. Four lifts a day, three hard sets each (4-6 reps on the big lifts, 6-8 on the rest). Six eight-week phases, each ending with a deload week.',
      tips: ['Do each workout once every seven days, in order, and keep at least one rest day between Upper Body B and Push.', 'Finish all the sets of one exercise before moving to the next.', 'When you reach the top of the rep range with good form and 1-2 reps still in the tank, add about 10 lb (5 lb if that is too big a jump).'] },
    { id: 'bls4', name: 'Bigger Leaner Stronger: 4-day', days: 4, phases: 1, level: 'Beginner to advanced', gear: 'Barbell, dumbbells, cable and machines', src: 'Bigger Leaner Stronger (4th ed.)', weekdays: L.PRESET[4],
      blurb: 'Push, Pull, Upper Body, Lower Body. The five-day plan with its two upper-body days merged into one.', tips: ['Any days work as long as each workout happens once every seven days, in order.'] },
    { id: 'bls3', name: 'Bigger Leaner Stronger: 3-day', days: 3, phases: 1, level: 'Beginner to advanced', gear: 'Barbell, dumbbells, cable and machines', src: 'Bigger Leaner Stronger (4th ed.)', weekdays: L.PRESET[3],
      blurb: 'Push, Pull, Lower Body. The classic push-pull-legs week for people who have three days to give.', tips: ['Leave at least one rest day between Pull and the leg workout.'] },
    { id: 'bls5db', name: 'Bigger Leaner Stronger: 5-day dumbbell', days: 5, phases: 1, level: 'Beginner to advanced', gear: 'Dumbbells, a pull-up bar and dip bars', src: 'Bigger Leaner Stronger (4th ed.)', weekdays: L.PRESET[5],
      blurb: 'The five-day plan using dumbbells, chin-ups and dips instead of barbells and machines.', tips: ['If you cannot find a good substitute for a lift, do three more sets of one you already have in that workout.'] },
    { id: 'bls4db', name: 'Bigger Leaner Stronger: 4-day dumbbell', days: 4, phases: 1, level: 'Beginner to advanced', gear: 'Dumbbells, a pull-up bar and dip bars', src: 'Bigger Leaner Stronger (4th ed.)', weekdays: L.PRESET[4], blurb: 'Push, Pull, Upper Body, Lower Body with dumbbells.', tips: [] },
    { id: 'bls3db', name: 'Bigger Leaner Stronger: 3-day dumbbell', days: 3, phases: 1, level: 'Beginner to advanced', gear: 'Dumbbells, a pull-up bar and dip bars', src: 'Bigger Leaner Stronger (4th ed.)', weekdays: L.PRESET[3], blurb: 'Push, Pull, Lower Body with dumbbells.', tips: [] },
    { id: 'tls5', name: 'Thinner Leaner Stronger: 5-day', days: 5, phases: 1, level: 'Beginner to intermediate', gear: 'Barbell, dumbbells, cable and machines', src: 'Thinner Leaner Stronger', weekdays: [1, 2, 3, 4, 5],
      blurb: 'One or two muscle groups a day: Chest & Abs, Back, Shoulders, Legs, Arms. A warm-up, then three working sets of 8-10 reps.',
      tips: ['In your first week use lighter weights for 10-12 reps to learn the moves, then go to 8-10 from week two.', 'Every working set of dips goes to failure (an assist machine is fine if you need one).', 'The ab moves can be done as a circuit between chest sets: crunch, leg raise, then air bicycles.'] },
    { id: 'tls4', name: 'Thinner Leaner Stronger: 4-day', days: 4, phases: 1, level: 'Beginner to intermediate', gear: 'Barbell, dumbbells, cable and machines', src: 'Thinner Leaner Stronger', weekdays: [1, 2, 4, 5],
      blurb: 'Chest & Triceps, Back & Biceps, Shoulders & Abs, Legs. The five-day plan doubled up so it fits four days.', tips: ['Alternate sets between the two muscles with about a minute of rest to keep the workout under an hour or so.'] },
    { id: 'tls3', name: 'Thinner Leaner Stronger: 3-day', days: 3, phases: 1, level: 'Beginner to intermediate', gear: 'Barbell, dumbbells, cable and machines', src: 'Thinner Leaner Stronger', weekdays: [1, 3, 5],
      blurb: 'Chest & Triceps, Back & Biceps, Legs & Shoulders. Long days, so alternate sets between the two muscles.', tips: ['Abs can go on a spare day or two so the workouts do not drag on.'] },
    { id: 'novice3', name: 'Novice strength: 3-day (A / B / A)', days: 3, phases: 1, level: 'Beginner', gear: 'Barbell, rack, bench, pull-up bar', src: 'Inspired by Starting Strength', weekdays: L.PRESET[3],
      blurb: 'Squat every workout, alternate bench press and overhead press, deadlift once a workout on A days, chin-ups on B days. Three sets of five.',
      tips: ['Start lighter than you think you need to and add a small amount (about 5 lb) every workout while it is easy.', 'Swap A and B each week if you like: A-B-A, then B-A-B.', 'When you miss your reps twice in a row on a lift, take about 10% off it and build back up.'] },
    { id: 'cali', name: 'Ultimate Calisthenics Athlete', days: 4, phases: 1, level: 'Pick your starting rung', gear: 'Floor, a pull-up bar, a bench or sturdy chair, parallel bars or two sturdy chairs for dips', src: 'Calisthenics: The True Bodyweight Training Guide, Bodyweight Strength Training Anatomy', weekdays: L.PRESET[4], builder: true,
      blurb: 'Push, pull, legs and core ladders. Three sets of 4-8 reps; when you reach 3 sets of 8 clean reps, climb a rung. If you cannot do one clean rep, drop a rung.',
      tips: ['Aim for at least 5 reps of each exercise; fewer than 1 means you should step back to an easier version.', 'Static holds (L-sit, handstand, planche progressions) are done for time: build up to about a minute before moving on.'] }
  ];
  var BYID = {}; PROGRAMS.forEach(function (p) { BYID[p.id] = p; });
  function get(id) { return BYID[id] || null; }
  function list() { return PROGRAMS.slice(); }

  // ------------------------------------------------------------------ calisthenics: ladders (easier -> harder; the last rung on the push, pull, dip and squat ladders needs a weighted vest)
  var LADDERS = {
    push: { label: 'Push-ups', names: ['Wall Push-up', 'Incline Push-up', 'Knee Push-up', 'Push-up', 'Diamond Push-up', 'Archer Push-up', 'Pseudo Planche Push-up', 'Weighted-Vest Push-up'], target: '4-8 Reps' },
    vpush: { label: 'Vertical push', names: ['Pike Push-up', 'Feet-Elevated Pike Push-up', 'Wall Handstand Push-up'], target: '4-8 Reps' },
    pull: { label: 'Pull-ups', names: ['Leg-Assisted Pull-up', 'Negative Pull-up', 'Chin-up', 'Pull-up', 'Wide-Grip Pull-up', 'Archer Pull-up', 'Sternum Pull-up', 'Weighted Pull-up'], target: '4-8 Reps' },
    hrow: { label: 'Rows', names: ['Inverted Row (sturdy table or low bar)', 'Feet-Elevated Inverted Row'], target: '6-10 Reps' },
    dips: { label: 'Dips', names: ['Bench Dip', 'Triceps Dips', 'Chest Dips', 'Weighted Dip'], target: '4-8 Reps' },
    squat: { label: 'Squats and lunges', names: ['Bodyweight Squat', 'Reverse Lunge (bodyweight)', 'Bulgarian Split Squat (bodyweight)', 'Box Pistol Squat', 'Pistol Squat', 'Weighted Pistol Squat'], target: '6-12 Reps' },
    hinge: { label: 'Hips and hamstrings', names: ['Glute Bridge', 'Single-Leg Glute Bridge', 'Towel Hamstring Curl', 'Single-Leg Romanian Deadlift (bodyweight)', 'Nordic Hamstring Curl (Negative)'], target: '8-15 Reps' },
    calf: { label: 'Calves', names: ['Single-Leg Calf Raise'], target: '10-20 Reps' },
    core: { label: 'Core', names: ['Plank', 'Hollow Body Hold', 'Hanging Knee Raise', 'Hanging Leg Raise', 'L-Sit', 'Dragon Flag (Negative)'], target: '' },
    skill: { label: 'Skills (holds)', names: ['Wall Handstand Hold', 'Frog Stand', 'Tuck Planche Hold'], target: '' }
  };
  var CAL_START = {                                                       // the rung each ladder starts on, by experience level
    beginner: { push: 1, vpush: 0, pull: 0, hrow: 0, dips: 0, squat: 0, hinge: 0, calf: 0, core: 0, skill: 0 },
    intermediate: { push: 3, vpush: 0, pull: 2, hrow: 1, dips: 1, squat: 2, hinge: 2, calf: 0, core: 2, skill: 0 },
    advanced: { push: 5, vpush: 1, pull: 4, hrow: 1, dips: 2, squat: 3, hinge: 3, calf: 0, core: 4, skill: 1 }
  };
  var CAL_DAYS = {                                                        // ladder keys per day
    1: [['Full Body', ['push', 'pull', 'squat', 'hinge', 'core']]],
    2: [['Full Body A', ['push', 'pull', 'squat', 'core']], ['Full Body B', ['vpush', 'hrow', 'hinge', 'skill']]],
    3: [['Full Body A', ['push', 'pull', 'squat', 'core']], ['Full Body B', ['vpush', 'hrow', 'hinge', 'skill']], ['Full Body C', ['dips', 'pull', 'squat', 'core']]],
    4: [['Upper A', ['push', 'pull', 'vpush', 'hrow', 'core']], ['Lower A', ['squat', 'hinge', 'calf', 'skill']], ['Upper B', ['dips', 'pull', 'push', 'hrow', 'core']], ['Lower B', ['squat', 'hinge', 'calf', 'core']]],
    5: [['Push', ['push', 'vpush', 'dips']], ['Pull', ['pull', 'hrow', 'core']], ['Legs', ['squat', 'hinge', 'calf']], ['Upper', ['push', 'pull', 'dips', 'hrow']], ['Core & Skills', ['core', 'skill', 'hinge']]],
    6: [['Push A', ['push', 'vpush', 'dips']], ['Pull A', ['pull', 'hrow', 'core']], ['Legs A', ['squat', 'hinge', 'calf']], ['Push B', ['dips', 'push', 'vpush']], ['Pull B', ['hrow', 'pull', 'skill']], ['Legs B', ['hinge', 'squat', 'core']]],
    7: [['Push A', ['push', 'vpush', 'dips']], ['Pull A', ['pull', 'hrow', 'core']], ['Legs A', ['squat', 'hinge', 'calf']], ['Push B', ['dips', 'push', 'vpush']], ['Pull B', ['hrow', 'pull', 'skill']], ['Legs B', ['hinge', 'squat', 'core']], ['Core & Skills', ['core', 'skill']]]
  };
  function clampRung(key, i) { return Math.max(0, Math.min(LADDERS[key].names.length - 1, i | 0)); }
  // opts: { days: n | weekdays: [..], level, rungs: { push: 3, ... }, deload: true, equip: [tokens], injuries, avoidMuscles, skip }
  // A rung the person's gear or injuries rule out is replaced by the nearest allowed one (easier first); a ladder with no allowed rung is left out.
  function caliBuild(opts) {
    opts = opts || {};
    var wds = opts.weekdays && opts.weekdays.length ? L.sortDays(opts.weekdays) : L.PRESET[Math.max(1, Math.min(7, opts.days || 4))], D = wds.length,
      level = CAL_START[opts.level] ? opts.level : 'beginner', rungs = {}, want = {}, key, spec, r, equip = opts.equip && opts.equip.length ? opts.equip : null,
      banned = L.bannedBy({ injuries: opts.injuries, avoidMuscles: opts.avoidMuscles, skip: opts.skip });
    function okAt(k, i) { var d = L.byName(LADDERS[k].names[i]); return !!d && (!equip || d.need.every(function (t) { return equip.indexOf(t) >= 0; })) && !banned(d).length; }
    function fit(k, i) { var j, n = LADDERS[k].names.length; for (j = i; j >= 0; j--) if (okAt(k, j)) return j; for (j = i + 1; j < n; j++) if (okAt(k, j)) return j; return -1; }
    function allowed(k) { var out = [], j; for (j = 0; j < LADDERS[k].names.length; j++) if (okAt(k, j)) out.push(j); return out; }
    for (key in LADDERS) { want[key] = clampRung(key, opts.rungs && opts.rungs[key] != null ? opts.rungs[key] : CAL_START[level][key]); rungs[key] = fit(key, want[key]); }
    var keep = CAL_DAYS[D].map(function (d) { return d[1].filter(function (k) { return rungs[k] >= 0; }); });
    if (!keep.every(function (k) { return k.length; })) return { ok: false, error: 'With your equipment and injury settings there is not enough left for a calisthenics day. Tick body weight (and a pull-up bar if you have one) or ease the injury settings.' };
    spec = { split: 'Calisthenics ladders (' + D + '-day)' + (opts.deload ? ' (deload week)' : ''), days: CAL_DAYS[D].map(function (d, i) {
      return { weekday: wds[i], label: d[0], key: 'cali', ex: keep[i].map(function (k) {
        var t = parseTarget(LADDERS[k].target), o = { name: LADDERS[k].names[rungs[k]], n: opts.deload ? 2 : 3 };
        if (t.lo) o.target = opts.deload ? deloadReps(t.lo) + ' Reps' : t.lo + '-' + t.hi + ' Reps';        // holds and core moves keep the library's own target
        return o;
      }) };
    }) };
    r = L.fromSpec(spec, { level: level, maxMin: opts.maxMin || 120, injuries: opts.injuries });
    if (!r.ok) return r;
    // remember which ladder every exercise belongs to (the review step's easier / harder arrows)
    keep.forEach(function (ks, di) { ks.forEach(function (k, ei) { var al = allowed(k); r.days[di].exercises[ei].ladder = { key: k, idx: Math.max(0, al.indexOf(rungs[k])), len: Math.max(1, al.length), label: LADDERS[k].label }; }); });
    r.rungs = rungs; r.wanted = want; r.level = level; r.program = 'cali'; r.deload = !!opts.deload; r.phase = 0;
    return r;
  }
  function caliStep(rungs, key, dir) { var o = {}, k; for (k in rungs) o[k] = rungs[k]; if (LADDERS[key]) o[key] = clampRung(key, (o[key] || 0) + dir); return o; }

  // ------------------------------------------------------------------ programs -> plans
  // opts: { phase: 1-6 (BLS 5-day), weekdays: [..] (default: the program's own), level, deload: true (the deload week of the chosen phase), maxMin }
  function dayList(id, phase) {
    var ph, i;
    switch (id) {
      case 'bls5': ph = B5_PHASES[Math.max(0, Math.min(5, (phase || 1) - 1))]; return ph.map(function (k, i) { return day(B5_LABELS[i], B5[k]); });
      case 'bls4': return B4; case 'bls3': return B3; case 'bls5db': return D5; case 'bls4db': return D4; case 'bls3db': return D3;
      case 'tls5': return T5; case 'tls4': return T4; case 'tls3': return T3; case 'novice3': return N3;
    }
    return null;
  }
  // the deload week: the same lifts, a warm-up where there was one, 2 hard sets, and the bottom of the rep range minus 2 reps (4-6 -> 2, 6-8 -> 4)
  function deloadReps(lo) { return Math.max(1, lo - 2); }
  var DL_ODD = { bls5: { 'Barbell Front Squat': 4 } };                    // the front squat's deload is printed as 4 reps in deloads 2, 4 and 6 although its working range is 4-6
  function deloadSpecDay(d, id) {
    return { label: d.label, ex: d.ex.map(function (e) {
      var t = parseTarget(e.target), reps = t.unit === 'reps' && t.lo ? deloadReps(t.lo) : 0;
      if (DL_ODD[id] && DL_ODD[id][e.name] != null) reps = DL_ODD[id][e.name];
      return { name: e.name, target: reps ? reps + ' Reps' : e.target, warm: e.warm, n: 2 };
    }) };
  }
  function build(id, opts) {
    opts = opts || {};
    var p = BYID[id], days, wds, spec, r;
    if (!p) return { ok: false, error: 'Unknown program.' };
    if (id === 'cali') return caliBuild({ days: opts.days || p.days, weekdays: opts.weekdays, level: opts.level, rungs: opts.rungs, deload: opts.deload, equip: opts.equip, injuries: opts.injuries, avoidMuscles: opts.avoidMuscles, skip: opts.skip, maxMin: opts.maxMin });
    days = dayList(id, opts.phase);
    if (opts.deload) days = days.map(function (d) { return deloadSpecDay(d, id); });
    wds = opts.weekdays && opts.weekdays.length === days.length ? L.sortDays(opts.weekdays) : p.weekdays.slice();
    spec = { split: p.name + (id === 'bls5' ? ', phase ' + (opts.phase || 1) : '') + (opts.deload ? ' (deload week)' : ''), days: days.map(function (d, i) { return { weekday: wds[i], label: d.label, key: 'prog', ex: d.ex }; }) };
    r = L.fromSpec(spec, { level: opts.level, maxMin: opts.maxMin || 120, equip: opts.equip });
    if (!r.ok) return r;
    r.program = id; r.phase = id === 'bls5' ? (opts.phase || 1) : 0; r.deload = !!opts.deload; r.level = opts.level || 'beginner';
    return r;
  }

  // ------------------------------------------------------------------ deloads
  var DOT = '·';
  function parseTarget(t) {                                                // '4-6 Reps' -> { lo, hi, unit }
    var m = /^\s*(\d+)(?:\s*-\s*(\d+))?\s*(Reps|Sec|Min)?/i.exec(String(t || ''));
    return m ? { lo: +m[1], hi: m[2] ? +m[2] : +m[1], unit: (m[3] || 'Reps').toLowerCase() } : { lo: 0, hi: 0, unit: 'reps' };
  }
  // routine -> a deload copy (a new object; the caller gives it an id). Two styles:
  //   'standard' (the default): same lifts and weights, 2 hard sets per lift (the warm-up stays), the bottom of the rep range minus 2 reps - about half the volume
  //   'light': 6-9 light sets a day at 40-50% of the normal weight, 8-10 reps, never to failure - the first four lifts of each workout, 2 sets each
  // Cardio entries keep their minutes, but hard or high-impact ones turn into easy walks.
  function deloadOf(routine, opts) {
    opts = opts || {};
    var light = opts.style === 'light', r = JSON.parse(JSON.stringify(routine || {})),
      set = function (type) { return { type: type, weight: '', reps: '', p2Weight: '', p2Reps: '' }; };
    r.name = String(routine && routine.name || 'Routine') + ' ' + DOT + ' Deload'; r.deloadOf = routine && routine.id || null; r.deloadStyle = light ? 'light' : 'standard';
    delete r.wizard; delete r.id;
    Object.keys(r.days || {}).forEach(function (k) {
      var lifts = [], cardio = [];
      (r.days[k] || []).forEach(function (e) { (e.cardio || e.muscle === 'CARDIO' ? cardio : lifts).push(e); });
      if (light) lifts = lifts.slice(0, 4);
      lifts.forEach(function (e) {
        var t = parseTarget(e.target), hadWarm = (e.sets || []).some(function (s) { return s.type === 'Warmup'; });
        if (t.unit === 'reps' && t.lo) e.target = light ? '8-10 Reps' : deloadReps(t.lo) + ' Reps';
        e.sets = (hadWarm && !light ? [set('Warmup')] : []).concat([set('Normal'), set('Normal')]);
      });
      cardio.forEach(function (e) {
        if (/hiit|interval|run|sprint|jump/i.test(e.name)) { e.name = 'Easy Walk'; e.note = 'Deload week: keep it gentle. Skip hard and high-impact cardio.'; }
        e.sets = [set('Normal')];
      });
      r.days[k] = lifts.concat(cardio);
    });
    return r;
  }

  // history (newest first) -> is a deload due?   opts: { everyWeeks: 8, since: ts (last deload or program start), targetOf(name) -> { sets, lo, hi } | null }
  var DAY = 86400000;
  function isDeloadRec(rec) { return !!rec.deload || /deload/i.test(String(rec.routineName || '')); }
  function deloadCheck(history, now, opts) {
    opts = opts || {}; now = now || Date.now();
    var every = Math.max(4, Math.min(12, opts.everyWeeks || 8)), recs = (history || []).filter(function (r) { return r && r.ts; }).sort(function (a, b) { return b.ts - a.ts; }), i, last = now, start = null, out = { due: false, weeks: 0, every: every, reasons: [], stalled: [], falling: [] };
    // 1. weeks of hard training in a row (a deload week, a gap of 10+ days, or the since-timestamp starts the count again)
    for (i = 0; i < recs.length; i++) {
      if (opts.since && recs[i].ts < opts.since) break;
      if (isDeloadRec(recs[i])) break;
      if (last - recs[i].ts > 10 * DAY) break;
      start = recs[i].ts; last = recs[i].ts;
    }
    out.weeks = start ? Math.floor((now - start) / (7 * DAY)) : 0;
    if (out.weeks >= every) out.reasons.push({ kind: 'schedule', text: 'You have trained hard for about ' + out.weeks + ' weeks in a row. A deload every ' + every + ' weeks or so keeps your joints and recovery on top of things.' });
    // 2. the stall rule: the last two sessions of an exercise both missed the target (fewer sets than planned, or reps below the bottom of the range)
    if (typeof opts.targetOf === 'function') {
      var by = {}, names = [];
      recs.filter(function (r) { return !isDeloadRec(r) && (!opts.since || r.ts >= opts.since); }).forEach(function (r) {
        (r.exercises || []).forEach(function (e) {
          if (e.partner && e.partner !== 'batman') return;                  // (player one's sets; in Duo mode the partner's sets are logged under 'robin')
          var work = (e.sets || []).filter(function (s) { return s.type !== 'Warmup'; });
          if (!work.length) return;
          (by[e.exercise] = by[e.exercise] || []).push({ ts: r.ts, sets: work });
        });
      });
      Object.keys(by).forEach(function (name) {
        var t = opts.targetOf(name), s = by[name].slice(0, 3), miss, top;
        if (!t || s.length < 2) return;
        miss = function (x) { return x.sets.length < (t.sets || 3) || x.sets.some(function (st) { return (parseInt(st.reps, 10) || 0) < t.lo; }); };
        if (miss(s[0]) && miss(s[1])) out.stalled.push({ name: name, primary: t.hi <= 6 });
        top = function (x) { return Math.max.apply(null, x.sets.map(function (st) { return parseFloat(st.weight) || 0; })); };
        if (s.length >= 3 && top(s[0]) < top(s[1]) && top(s[1]) < top(s[2])) out.falling.push(name);
      });
      if (out.stalled.filter(function (x) { return x.primary; }).length >= 2 || out.stalled.length >= 3) out.reasons.push({ kind: 'stall', text: 'You missed your target reps or sets two sessions in a row on ' + out.stalled.map(function (x) { return x.name; }).slice(0, 3).join(', ') + '. A lighter week usually fixes that.' });
    }
    out.due = out.reasons.length > 0;
    return out;
  }

  // the Pyramid's five-question check-up (answers: { dread, sleep, loads, stress, aches } true/false)
  function deloadAssess(a) {
    a = a || {};
    var yes = ['dread', 'sleep', 'loads', 'stress', 'aches'].filter(function (k) { return !!a[k]; }), onlyAches = yes.length === 1 && yes[0] === 'aches';
    if (yes.length >= 2) return { action: 'deload', yes: yes.length, text: 'Two or more of these are true, so a deload week is a good idea: two easy sets per lift at your normal weights, very few reps.' };
    if (onlyAches) return { action: 'highrep', yes: 1, text: 'Only aches and pains are worse. Try a lighter, higher-rep week and ease off whatever hurts rather than a full deload.' };
    return { action: 'continue', yes: yes.length, text: 'You are recovering well. Keep training hard.' };
  }

  root.SICPROGRAMS = { PROGRAMS: PROGRAMS, LADDERS: LADDERS, CAL_START: CAL_START, get: get, list: list, build: build, caliBuild: caliBuild, caliStep: caliStep, deloadOf: deloadOf, deloadCheck: deloadCheck, deloadAssess: deloadAssess, parseTarget: parseTarget, dayList: dayList, CALI_ROWS: CALI_ROWS };
})(typeof window !== 'undefined' ? window : globalThis);
