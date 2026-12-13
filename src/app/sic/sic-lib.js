/* ============================================================================================
   SIC exercise library + routine generator (v0.6.0)  -  pure functions, no DOM (window.SICLIB)
   Used by the Routine Builder Wizard (sic-wizard.js).

   Built from the two books the user supplied (Bigger Leaner Stronger 4th ed., The Muscle & Strength Pyramid 2nd ed.):
     - every muscle gets 10-20 hard sets a week (Pyramid: novice 10-12, intermediate 13-15, advanced 16-20; BLS: 9-12 for beginners)
     - every muscle is trained at least twice a week when there are 2+ training days (full body x2-3, upper/lower x2, PPL x2)
     - every workout starts with its biggest, most taxing compound lift and works down to isolation lifts (BLS + Pyramid)
     - rep ranges follow the Pyramid (heavy free-weight compounds 3-8, machine / lighter compounds 6-15, isolation 8-20)
     - straight sets only: Super sets and Drop sets are left out unless the user asks for them
     - exercises have a main muscle plus the muscles that help (Pyramid movement-pattern table); a helper counts half a set
     - injuries / problem areas: every exercise carries a strain rating per body area; the generator leaves out or swaps
       the exercises that load an area the user wants to protect ("if it hurts, swap it for a comparable pain-free movement")
   The generator builds one week from  (the weekdays you train, the equipment you have, injuries, level, options).
   ============================================================================================ */
(function (root) {
  'use strict';
  var MU = ['CHEST', 'BACK', 'SHOULDERS', 'BICEPS', 'TRICEPS', 'QUADS', 'HAMSTRINGS', 'GLUTES', 'CALVES', 'CORE'];
  var MNAME = { CHEST: 'Chest', BACK: 'Back', SHOULDERS: 'Shoulders', BICEPS: 'Biceps', TRICEPS: 'Triceps', QUADS: 'Quads', HAMSTRINGS: 'Hamstrings', GLUTES: 'Glutes', CALVES: 'Calves', CORE: 'Abs / core', FOREARMS: 'Forearms' };
  var APPMU = { CHEST: 'CHEST', BACK: 'BACK', SHOULDERS: 'SHOULDERS', BICEPS: 'BICEPS', TRICEPS: 'TRICEPS', QUADS: 'QUADS', HAMSTRINGS: 'QUADS', GLUTES: 'QUADS', CALVES: 'CALVES', CORE: 'CORE', FOREARMS: 'BICEPS' };   // the app's own muscle labels (icons, analytics)
  var ABBR = { CH: 'CHEST', BK: 'BACK', SH: 'SHOULDERS', BI: 'BICEPS', TR: 'TRICEPS', QD: 'QUADS', HM: 'HAMSTRINGS', GL: 'GLUTES', CF: 'CALVES', AB: 'CORE', FA: 'FOREARMS' };
  var WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var MIN = 10, MAX = 20;
  var LEVELS = {
    beginner: { label: 'Beginner', hint: 'Under about a year of steady lifting', goal: 10, soft: 12 },
    intermediate: { label: 'Intermediate', hint: 'About one to three years', goal: 13, soft: 15 },
    advanced: { label: 'Advanced', hint: 'Three or more years, progress has slowed', goal: 16, soft: 18 }
  };
  var TIMES = [45, 60, 75, 90];

  // ------------------------------------------------------------------ body areas for the injury step (code = letter used in the strain ratings below)
  var AREAS = [
    { id: 'neck', code: 'N', label: 'Neck', hint: 'strain, stiff or pinched neck' },
    { id: 'shoulder', code: 'S', label: 'Shoulder', hint: 'rotator cuff, impingement, past dislocation' },
    { id: 'elbow', code: 'E', label: 'Elbow', hint: "tennis or golfer's elbow, tendon pain" },
    { id: 'wrist', code: 'W', label: 'Wrist / hand', hint: 'sprain, carpal tunnel, weak grip' },
    { id: 'upper', code: 'U', label: 'Upper back / ribs', hint: 'between the shoulder blades, rib or thoracic pain' },
    { id: 'lower', code: 'L', label: 'Lower back', hint: 'disc, strain, sciatica' },
    { id: 'hip', code: 'H', label: 'Hip / groin', hint: 'impingement, groin strain, bursitis' },
    { id: 'knee', code: 'K', label: 'Knee', hint: 'meniscus, ligament, kneecap pain' },
    { id: 'ankle', code: 'A', label: 'Ankle / foot / Achilles', hint: 'sprain, Achilles, plantar fasciitis' }
  ];

  // ------------------------------------------------------------------ equipment the wizard asks about
  var MACHINES = [['mch:chestpress', 'Chest press machine'], ['mch:pecdeck', 'Pec deck / rear-delt fly machine'], ['mch:shoulderpress', 'Shoulder press machine'], ['mch:latpull', 'Lat pulldown machine'],
    ['mch:row', 'Seated row machine'], ['mch:legpress', 'Leg press'], ['mch:hack', 'Hack squat machine'], ['mch:legext', 'Leg extension'], ['mch:legcurl', 'Leg curl (seated or lying)'],
    ['mch:hipabd', 'Hip abduction / adduction'], ['mch:glute', 'Glute machine (kickback / hip drive)'], ['mch:calf', 'Calf raise machine'], ['mch:assist', 'Assisted pull-up / dip machine'],
    ['mch:smith', 'Smith machine'], ['mch:abs', 'Ab crunch machine'], ['mch:backext', 'Back extension bench'], ['mch:curl', 'Biceps curl machine'], ['mch:tricep', 'Triceps extension / dip machine']];
  var EQ = [
    { id: 'machines', label: 'Gym machines', icon: 'fa-gears', ask: 'Which machines do you have?', subs: MACHINES },
    { id: 'cable', label: 'Cable machines', icon: 'fa-link', token: 'cable' },
    { id: 'free', label: 'Free weights', icon: 'fa-dumbbell', ask: 'Which free weights?', subs: [['db', 'Dumbbells'], ['bb', 'Barbells'], ['kb', 'Kettlebells']], also: { ask: 'Also have:', subs: [['bench', 'Bench (flat or adjustable)'], ['rack', 'Squat / power rack']] } },
    { id: 'band', label: 'Resistance bands', icon: 'fa-grip-lines', token: 'band' },
    { id: 'bw', label: 'Body weight exercises', icon: 'fa-person', token: 'bw', ask: 'Do you have:', subs: [['pullup', 'Pull-up bar'], ['dip', 'Dip bars / parallel bars']],
      worn: { label: 'Worn weights', ask: 'Which worn weights?', subs: [['vest', 'Weighted vest'], ['ankle', 'Ankle weights'], ['wrist', 'Wrist weights']] } }
  ];
  function allTokens() {
    var t = [];
    MACHINES.forEach(function (m) { t.push(m[0]); });
    t.push('cable', 'db', 'bb', 'kb', 'bench', 'rack', 'band', 'bw', 'pullup', 'dip', 'vest', 'ankle', 'wrist');
    return t;
  }
  function fullGym() { var t = []; MACHINES.forEach(function (m) { t.push(m[0]); }); return t.concat(['cable', 'db', 'bb', 'bench', 'rack', 'bw', 'pullup', 'dip']); }

  // ------------------------------------------------------------------ the library
  // [name, MAIN muscle ('GR:specific part'), helpers (counted half; '~text' = a stabiliser that is only listed), tier (3 heavy compound, 2 compound, 1 isolation),
  //  equipment needed (ALL of it), role, reps ('lo-hi', trailing s = seconds), strain on body areas (N neck, S shoulder, E elbow, W wrist, U upper back, L lower back, H hip, K knee, A ankle; 1 light, 2 moderate, 3 high)]
  // inside a role the order is the order of preference; the generator rotates through them so a routine does not repeat itself
  var L = [
    // ---- squat pattern: quads + glutes (Pyramid: erectors help when the weight is free)
    ['Barbell Back Squat', 'QD:quads', 'GL:glutes,~adductors,~spinal erectors,~abs', 3, 'bb,rack', 'squat', '4-6', 'K2 H2 L2 A1 S1 W1 N1'],
    ['Leg Press', 'QD:quads', 'GL:glutes,~adductors', 3, 'mch:legpress', 'squat', '8-12', 'K2 H1 L1'],
    ['Hack Squat', 'QD:quads', 'GL:glutes', 3, 'mch:hack', 'squat', '8-12', 'K2 H1'],
    ['Smith Machine Squat', 'QD:quads', 'GL:glutes,~spinal erectors', 3, 'mch:smith', 'squat', '6-10', 'K2 H1 L1 S1 W1'],
    ['Front Squat', 'QD:quads', 'GL:glutes,~upper back,~abs', 3, 'bb,rack', 'squat', '5-8', 'K2 H1 L1 W2 S1 U1'],
    ['Dumbbell Goblet Squat', 'QD:quads', 'GL:glutes,~abs', 2, 'db', 'squat', '8-12', 'K1 H1 L1 W1'],
    ['Kettlebell Goblet Squat', 'QD:quads', 'GL:glutes,~abs', 2, 'kb', 'squat', '8-12', 'K1 H1 L1 W1'],
    ['Weighted-Vest Squat', 'QD:quads', 'GL:glutes', 2, 'bw,vest', 'squat', '10-15', 'K1 H1 L1'],
    ['Bodyweight Squat', 'QD:quads', 'GL:glutes', 2, 'bw', 'squat', '15-25', 'K1 H1'],
    ['Banded Squat', 'QD:quads', 'GL:glutes', 2, 'band', 'squat', '12-20', 'K1 H1'],
    // ---- single-leg work
    ['Dumbbell Walking Lunge', 'QD:quads', 'GL:glutes,HM:hamstrings,~adductors', 2, 'db', 'lunge', '8-12', 'K2 H2 A1 W1'],
    ['Bulgarian Split Squat', 'QD:quads', 'GL:glutes,~adductors', 2, 'db,bench', 'lunge', '8-12', 'K2 H2 A1 W1'],
    ['Dumbbell Step-up', 'QD:quads', 'GL:glutes', 2, 'db,bench', 'lunge', '8-12', 'K2 H1 A1 W1'],
    ['Dumbbell Split Squat', 'QD:quads', 'GL:glutes,~adductors', 2, 'db', 'lunge', '8-12', 'K2 H1 A1 W1'],
    ['Barbell Reverse Lunge', 'QD:quads', 'GL:glutes,HM:hamstrings', 2, 'bb', 'lunge', '8-10', 'K1 H2 L1 A1 W1 S1'],
    ['Kettlebell Lunge', 'QD:quads', 'GL:glutes,HM:hamstrings', 2, 'kb', 'lunge', '8-12', 'K2 H1 A1 W1'],
    ['Weighted-Vest Reverse Lunge', 'QD:quads', 'GL:glutes', 2, 'bw,vest', 'lunge', '10-12', 'K1 H1 A1'],
    ['Reverse Lunge (bodyweight)', 'QD:quads', 'GL:glutes', 2, 'bw', 'lunge', '12-20', 'K1 H1 A1'],
    ['Bulgarian Split Squat (bodyweight)', 'QD:quads', 'GL:glutes', 2, 'bw,bench', 'lunge', '10-15', 'K2 H1 A1'],
    // ---- hip hinge: hamstrings + glutes (Pyramid: erectors and scapular retractors help)
    ['Romanian Deadlift', 'HM:hamstrings', 'GL:glutes,~spinal erectors,~grip', 3, 'bb', 'hinge', '6-10', 'L2 H2 K1 W1'],
    ['Dumbbell Romanian Deadlift', 'HM:hamstrings', 'GL:glutes,~spinal erectors,~grip', 3, 'db', 'hinge', '8-12', 'L2 H2 K1 W1'],
    ['Kettlebell Romanian Deadlift', 'HM:hamstrings', 'GL:glutes,~spinal erectors,~grip', 3, 'kb', 'hinge', '8-12', 'L2 H1 K1 W1'],
    ['Banded Romanian Deadlift', 'HM:hamstrings', 'GL:glutes', 2, 'band', 'hinge', '12-15', 'L1 H1'],
    ['Single-Leg Romanian Deadlift (bodyweight)', 'HM:hamstrings', 'GL:glutes,~calves', 2, 'bw', 'hinge', '8-12', 'L1 H1 K1 A2'],
    ['Barbell Deadlift', 'BK:erectors and traps', 'HM:hamstrings,GL:glutes,~quads,~grip', 3, 'bb', 'deadlift', '4-6', 'L3 H2 K1 W2 U1'],
    ['Dumbbell Deadlift', 'BK:erectors and traps', 'HM:hamstrings,GL:glutes,~quads,~grip', 3, 'db', 'deadlift', '6-10', 'L2 H2 K1 W2'],
    ['Kettlebell Deadlift', 'BK:erectors and traps', 'HM:hamstrings,GL:glutes,~quads,~grip', 3, 'kb', 'deadlift', '8-12', 'L2 H1 K1 W1'],
    // ---- hip extension: glutes (Pyramid: hamstrings help)
    ['Barbell Hip Thrust', 'GL:glutes', 'HM:hamstrings,~quads', 3, 'bb,bench', 'hip', '6-10', 'H2 L1 K1'],
    ['Glute Drive Machine', 'GL:glutes', 'HM:hamstrings', 2, 'mch:glute', 'hip', '8-12', 'H1 L1'],
    ['Dumbbell Hip Thrust', 'GL:glutes', 'HM:hamstrings', 2, 'db,bench', 'hip', '8-12', 'H1 L1 K1'],
    ['Kettlebell Swing', 'GL:glutes', 'HM:hamstrings,~spinal erectors,~abs,~grip', 2, 'kb', 'hip', '10-15', 'L2 H1 K1 W1 S1'],
    ['Cable Pull-Through', 'GL:glutes', 'HM:hamstrings', 2, 'cable', 'hip', '10-15', 'L1 H1'],
    ['Weighted-Vest Glute Bridge', 'GL:glutes', 'HM:hamstrings', 2, 'bw,vest', 'hip', '10-15', 'L1 H1'],
    ['Glute Bridge', 'GL:glutes', 'HM:hamstrings', 1, 'bw', 'hip', '15-20', 'L1 H1'],
    ['Cable Glute Kickback', 'GL:glutes', '', 1, 'cable', 'gluteiso', '12-15', 'H1 L1'],
    ['Hip Abduction Machine', 'GL:glute med and min', '~tensor fasciae latae', 1, 'mch:hipabd', 'gluteiso', '12-20', 'H1'],
    ['Glute Kickback Machine', 'GL:glutes', '', 1, 'mch:glute', 'gluteiso', '10-15', 'H1'],
    ['Banded Glute Kickback', 'GL:glutes', '', 1, 'band', 'gluteiso', '15-20', 'H1'],
    ['Ankle-Weight Glute Kickback', 'GL:glutes', '', 1, 'ankle', 'gluteiso', '12-20', 'H1 L1'],
    ['Donkey Kick', 'GL:glutes', '', 1, 'bw', 'gluteiso', '15-20', 'W2 K1 H1 L1'],
    // ---- hamstring / quad / calf isolation
    ['Leg Curl Machine', 'HM:hamstrings', '~calves', 1, 'mch:legcurl', 'legcurl', '8-12', 'K1'],
    ['Ankle-Weight Standing Leg Curl', 'HM:hamstrings', '', 1, 'ankle', 'legcurl', '12-15', 'K1 A1'],
    ['Towel Hamstring Curl', 'HM:hamstrings', '~glutes,~abs', 1, 'bw', 'legcurl', '8-12', 'K1 L1'],
    ['Banded Leg Curl', 'HM:hamstrings', '', 1, 'band', 'legcurl', '12-15', 'K1'],
    ['Leg Extension Machine', 'QD:quads', '', 1, 'mch:legext', 'legext', '10-15', 'K2'],
    ['Ankle-Weight Leg Extension', 'QD:quads', '', 1, 'ankle', 'legext', '12-20', 'K2'],
    ['Wall Sit', 'QD:quads', '~glutes', 1, 'bw', 'legext', '30-60s', 'K2'],
    ['Standing Calf Raise Machine', 'CF:calves (gastrocnemius)', '~soleus', 1, 'mch:calf', 'calf', '8-15', 'A2'],
    ['Leg Press Calf Raise', 'CF:calves (gastrocnemius)', '~soleus', 1, 'mch:legpress', 'calf', '10-20', 'A2 K1'],
    ['Smith Machine Calf Raise', 'CF:calves (gastrocnemius)', '~soleus', 1, 'mch:smith', 'calf', '10-20', 'A2 L1'],
    ['Seated Calf Raise Machine', 'CF:calves (soleus)', '~gastrocnemius', 1, 'mch:calf', 'calf', '10-20', 'A2 K1'],
    ['Dumbbell Standing Calf Raise', 'CF:calves (gastrocnemius)', '~soleus,~grip', 1, 'db', 'calf', '12-20', 'A2 W1'],
    ['Dumbbell Seated Calf Raise', 'CF:calves (soleus)', '~gastrocnemius', 1, 'db,bench', 'calf', '12-20', 'A2 K1'],
    ['Weighted-Vest Calf Raise', 'CF:calves (gastrocnemius)', '~soleus', 1, 'bw,vest', 'calf', '12-20', 'A2'],
    ['Single-Leg Calf Raise', 'CF:calves (gastrocnemius)', '~soleus', 1, 'bw', 'calf', '12-20', 'A2'],
    ['Kettlebell Calf Raise', 'CF:calves (gastrocnemius)', '~soleus', 1, 'kb', 'calf', '12-20', 'A2 W1'],
    ['Banded Calf Raise', 'CF:calves (gastrocnemius)', '~soleus', 1, 'band', 'calf', '15-25', 'A2'],
    ['Barbell Standing Calf Raise', 'CF:calves (gastrocnemius)', '~soleus,~spinal erectors', 1, 'bb', 'calf', '10-20', 'A2 N1 L1'],
    // ---- chest: horizontal press (Pyramid: chest + front delts; triceps help), incline, fly
    ['Barbell Bench Press', 'CH:chest', 'SH:front delts,TR:triceps', 3, 'bb,bench', 'hpress', '4-6', 'S2 E1 W1 U1'],
    ['Dumbbell Bench Press', 'CH:chest', 'SH:front delts,TR:triceps', 3, 'db,bench', 'hpress', '6-10', 'S2 E1 W1'],
    ['Smith Machine Bench Press', 'CH:chest', 'SH:front delts,TR:triceps', 3, 'mch:smith', 'hpress', '6-10', 'S2 E1 W1'],
    ['Machine Chest Press', 'CH:chest', 'SH:front delts,TR:triceps', 2, 'mch:chestpress', 'hpress', '8-12', 'S1 E1'],
    ['Dumbbell Floor Press', 'CH:chest', 'TR:triceps,SH:front delts', 2, 'db', 'hpress', '8-12', 'S1 E1 W1'],
    ['Kettlebell Floor Press', 'CH:chest', 'TR:triceps,SH:front delts', 2, 'kb', 'hpress', '8-12', 'S1 E1 W1'],
    ['Weighted-Vest Push-up', 'CH:chest', 'SH:front delts,TR:triceps,~abs', 2, 'bw,vest', 'hpress', '8-15', 'S1 E1 W2'],
    ['Push-up', 'CH:chest', 'SH:front delts,TR:triceps,~abs', 2, 'bw', 'hpress', '10-25', 'S1 E1 W2'],
    ['Band Chest Press', 'CH:chest', 'SH:front delts,TR:triceps', 2, 'band', 'hpress', '10-15', 'S1 E1'],
    ['Incline Barbell Bench Press', 'CH:upper chest', 'SH:front delts,TR:triceps', 3, 'bb,bench', 'ipress', '6-8', 'S2 E1 W1'],
    ['Incline Dumbbell Bench Press', 'CH:upper chest', 'SH:front delts,TR:triceps', 3, 'db,bench', 'ipress', '8-12', 'S2 E1 W1'],
    ['Chest Dips', 'CH:lower chest', 'TR:triceps,SH:front delts', 2, 'dip', 'ipress', '8-12', 'S3 E2 W1'],
    ['Feet-Elevated Push-up', 'CH:upper chest', 'SH:front delts,TR:triceps,~abs', 2, 'bw,bench', 'ipress', '10-20', 'S2 E1 W2'],
    ['Cable Crossover', 'CH:chest', 'SH:front delts*.25', 1, 'cable', 'fly', '10-15', 'S1 E1'],
    ['Low-to-High Cable Fly', 'CH:upper chest', 'SH:front delts*.25', 1, 'cable', 'fly', '10-15', 'S1 E1'],
    ['Pec Deck Fly', 'CH:chest', 'SH:front delts*.25', 1, 'mch:pecdeck', 'fly', '10-15', 'S1'],
    ['Dumbbell Fly', 'CH:chest', 'SH:front delts*.25', 1, 'db,bench', 'fly', '10-12', 'S2 E1'],
    ['Dumbbell Floor Fly', 'CH:chest', 'SH:front delts*.25', 1, 'db', 'fly', '10-12', 'S1 E1'],
    ['Band Chest Fly', 'CH:chest', 'SH:front delts*.25', 1, 'band', 'fly', '12-15', 'S1 E1'],
    // ---- back: horizontal pull (Pyramid: lats + scapular retractors; rear delts, biceps help), vertical pull (lats + biceps; rear delts help), isolation
    ['Barbell Row', 'BK:lats and mid-back', 'BI:biceps,SH:rear delts*.25,~spinal erectors,~grip', 3, 'bb', 'hrow', '6-8', 'L2 U1 S1 E1 W1'],
    ['Pendlay Row', 'BK:lats and mid-back', 'BI:biceps,SH:rear delts*.25,~spinal erectors,~grip', 3, 'bb', 'hrow', '5-8', 'L2 S1 E1 W1'],
    ['Chest-Supported Dumbbell Row', 'BK:lats and mid-back', 'BI:biceps,SH:rear delts*.25', 2, 'db,bench', 'hrow', '8-12', 'S1 E1 W1'],
    ['One-Arm Dumbbell Row', 'BK:lats and mid-back', 'BI:biceps,SH:rear delts*.25,~grip', 2, 'db', 'hrow', '8-12', 'L1 S1 E1 W1'],
    ['Seated Cable Row', 'BK:lats and mid-back', 'BI:biceps,SH:rear delts*.25', 2, 'cable', 'hrow', '8-12', 'L1 S1 E1 W1'],
    ['Seated Row Machine', 'BK:lats and mid-back', 'BI:biceps,SH:rear delts*.25', 2, 'mch:row', 'hrow', '8-12', 'S1 E1'],
    ['Kettlebell Row', 'BK:lats and mid-back', 'BI:biceps,SH:rear delts*.25,~grip', 2, 'kb', 'hrow', '8-12', 'L1 S1 E1 W1'],
    ['Band Row', 'BK:lats and mid-back', 'BI:biceps,SH:rear delts*.25', 2, 'band', 'hrow', '12-15', 'S1 E1'],
    ['Inverted Row (sturdy table or low bar)', 'BK:lats and mid-back', 'BI:biceps,SH:rear delts*.25,~abs', 2, 'bw', 'hrow', '8-15', 'S1 E1 W1'],
    ['Weighted Pull-up', 'BK:lats', 'BI:biceps,SH:rear delts*.25,~grip', 3, 'pullup,vest', 'vpull', '5-8', 'S2 E3 W1'],
    ['Pull-up', 'BK:lats', 'BI:biceps,SH:rear delts*.25,~grip', 3, 'pullup', 'vpull', '6-10', 'S2 E2 W1'],
    ['Chin-up', 'BK:lats', 'BI:biceps,SH:rear delts*.25,~grip', 3, 'pullup', 'vpull', '6-10', 'S1 E2 W1'],
    ['Lat Pulldown', 'BK:lats', 'BI:biceps,SH:rear delts*.25', 2, 'mch:latpull', 'vpull', '8-12', 'S1 E1'],
    ['Cable Lat Pulldown', 'BK:lats', 'BI:biceps,SH:rear delts*.25', 2, 'cable', 'vpull', '8-12', 'S1 E1'],
    ['Neutral-Grip Cable Pulldown', 'BK:lats', 'BI:biceps,SH:rear delts*.25', 2, 'cable', 'vpull', '8-12', 'S1 E1'],
    ['Assisted Pull-up', 'BK:lats', 'BI:biceps,SH:rear delts*.25', 2, 'mch:assist', 'vpull', '8-12', 'S2 E1'],
    ['Band Pulldown', 'BK:lats', 'BI:biceps,SH:rear delts*.25', 2, 'band', 'vpull', '10-15', 'S1 E1'],
    ['Straight-Arm Pulldown', 'BK:lats', 'TR:triceps', 1, 'cable', 'bkiso', '10-15', 'S1'],
    ['Dumbbell Pullover', 'BK:lats', 'TR:triceps,CH:chest', 1, 'db,bench', 'bkiso', '10-12', 'S2 E1'],
    ['Back Extension', 'BK:erectors', 'GL:glutes,HM:hamstrings', 1, 'mch:backext', 'bkiso', '10-15', 'L3 H1'],
    ['Barbell Shrug', 'BK:upper traps', '~grip', 1, 'bb', 'bkiso', '8-12', 'N1 W2 S1 U1'],
    ['Dumbbell Shrug', 'BK:upper traps', '~grip', 1, 'db', 'bkiso', '10-15', 'N1 W1'],
    ['Superman', 'BK:erectors', 'GL:glutes', 1, 'bw', 'bkiso', '12-20', 'L2'],
    ['Reverse Snow Angel', 'BK:mid-back', 'SH:rear delts', 1, 'bw', 'bkiso', '12-20', 'S1 L1'],
    // ---- shoulders: vertical press (Pyramid: front delts + triceps; side delts help), side delts, rear delts
    ['Standing Barbell Overhead Press', 'SH:front delts', 'TR:triceps,~side delts,~upper chest,~abs', 3, 'bb', 'vpress', '5-8', 'S3 L2 E1 W1 N1'],
    ['Dumbbell Shoulder Press', 'SH:front delts', 'TR:triceps,~side delts', 3, 'db', 'vpress', '6-10', 'S2 L1 E1 W1'],
    ['Smith Machine Shoulder Press', 'SH:front delts', 'TR:triceps,~side delts', 3, 'mch:smith', 'vpress', '6-10', 'S2 L1'],
    ['Machine Shoulder Press', 'SH:front delts', 'TR:triceps,~side delts', 2, 'mch:shoulderpress', 'vpress', '8-12', 'S1 E1'],
    ['Kettlebell Press', 'SH:front delts', 'TR:triceps,~side delts,~abs', 2, 'kb', 'vpress', '6-10', 'S2 L1 W1'],
    ['Arnold Press', 'SH:front delts', 'TR:triceps,~side delts', 2, 'db', 'vpress', '8-12', 'S2 W1'],
    ['Pike Push-up', 'SH:front delts', 'TR:triceps,~side delts', 2, 'bw', 'vpress', '8-15', 'S2 W2 E1'],
    ['Band Overhead Press', 'SH:front delts', 'TR:triceps,~side delts', 2, 'band', 'vpress', '10-15', 'S1'],
    ['Dumbbell Lateral Raise', 'SH:side delts', '', 1, 'db', 'lat', '12-15', 'S2'],
    ['Cable Lateral Raise', 'SH:side delts', '', 1, 'cable', 'lat', '12-15', 'S1'],
    ['Band Lateral Raise', 'SH:side delts', '', 1, 'band', 'lat', '15-20', 'S1'],
    ['Wrist-Weight Lateral Raise', 'SH:side delts', '', 1, 'wrist', 'lat', '15-20', 'S1 W1'],
    ['Reverse Pec Deck', 'SH:rear delts', 'BK:mid-back', 1, 'mch:pecdeck', 'rear', '12-15', 'S1'],
    ['Cable Face Pull', 'SH:rear delts', 'BK:mid-back,~rotator cuff', 1, 'cable', 'rear', '12-15', 'S1 N1'],
    ['Bent-Over Dumbbell Rear Delt Fly', 'SH:rear delts', 'BK:mid-back', 1, 'db', 'rear', '12-15', 'S1 L1'],
    ['Band Pull-Apart', 'SH:rear delts', 'BK:mid-back', 1, 'band', 'rear', '15-20', 'S1'],
    ['Band Face Pull', 'SH:rear delts', 'BK:mid-back', 1, 'band', 'rear', '15-20', 'S1'],
    ['Prone Y Raise', 'SH:rear delts', 'BK:mid-back', 1, 'bw', 'rear', '12-20', 'S1 L1 N1'],
    // ---- arms
    ['Barbell Curl', 'BI:biceps', '~forearms', 1, 'bb', 'curl', '8-12', 'E2 W2'],
    ['Dumbbell Curl', 'BI:biceps', '~forearms', 1, 'db', 'curl', '8-12', 'E1 W1'],
    ['Hammer Curl', 'BI:brachialis and biceps', '~forearms', 1, 'db', 'curl', '8-12', 'E1 W1'],
    ['Cable Curl', 'BI:biceps', '~forearms', 1, 'cable', 'curl', '10-15', 'E1 W1'],
    ['Biceps Curl Machine', 'BI:biceps', '', 1, 'mch:curl', 'curl', '10-12', 'E1'],
    ['Incline Dumbbell Curl', 'BI:biceps (long head)', '', 1, 'db,bench', 'curl', '10-12', 'E1 S1 W1'],
    ['Preacher Curl', 'BI:biceps (short head)', '', 1, 'db,bench', 'curl', '8-12', 'E2 W1'],
    ['Kettlebell Curl', 'BI:biceps', '~forearms', 1, 'kb', 'curl', '8-12', 'E1 W1'],
    ['Band Curl', 'BI:biceps', '', 1, 'band', 'curl', '12-20', 'E1'],
    ['Wrist-Weight Curl', 'BI:biceps', '', 1, 'wrist', 'curl', '15-20', 'E1 W1'],
    ['Triceps Pushdown', 'TR:triceps', '', 1, 'cable', 'ext', '10-15', 'E2 W1'],
    ['Cable Rope Pushdown', 'TR:triceps', '', 1, 'cable', 'ext', '10-15', 'E1'],
    ['Overhead Cable Extension', 'TR:triceps (long head)', '', 1, 'cable', 'ext', '10-15', 'E2 S1'],
    ['Machine Triceps Extension', 'TR:triceps', '', 1, 'mch:tricep', 'ext', '10-15', 'E1'],
    ['Overhead Dumbbell Extension', 'TR:triceps (long head)', '', 1, 'db', 'ext', '10-12', 'E2 S2 W1'],
    ['Skull Crusher', 'TR:triceps', '', 1, 'bb,bench', 'ext', '8-12', 'E3 S1 W2'],
    ['Dumbbell Skull Crusher', 'TR:triceps', '', 1, 'db,bench', 'ext', '8-12', 'E3 S1 W1'],
    ['Dumbbell Kickback', 'TR:triceps', '', 1, 'db', 'ext', '12-15', 'E1 S1'],
    ['Kettlebell Overhead Extension', 'TR:triceps (long head)', '', 1, 'kb', 'ext', '10-15', 'E2 S1 W1'],
    ['Band Pushdown', 'TR:triceps', '', 1, 'band', 'ext', '12-20', 'E1'],
    ['Close-Grip Bench Press', 'TR:triceps', 'CH:chest,SH:front delts', 2, 'bb,bench', 'tripress', '6-10', 'E2 W2 S2'],
    ['Triceps Dips', 'TR:triceps', 'CH:lower chest,SH:front delts', 2, 'dip', 'tripress', '8-12', 'S3 E2 W1'],
    ['Diamond Push-up', 'TR:triceps', 'CH:chest,SH:front delts', 2, 'bw', 'tripress', '10-20', 'E2 W3 S1'],
    ['Bench Dip', 'TR:triceps', 'SH:front delts', 2, 'bw,bench', 'tripress', '10-20', 'S3 E2 W2'],
    // ---- abs / core
    ['Cable Crunch', 'AB:abs', '', 1, 'cable', 'abs', '10-15', 'L1 N1'],
    ['Hanging Leg Raise', 'AB:abs (lower)', '~hip flexors,~grip', 1, 'pullup', 'abs', '8-15', 'S1 W1 L1 H1'],
    ['Hanging Knee Raise', 'AB:abs (lower)', '~hip flexors,~grip', 1, 'pullup', 'abs', '10-15', 'S1 W1 H1'],
    ['Ab Crunch Machine', 'AB:abs', '', 1, 'mch:abs', 'abs', '10-15', 'L1 N1'],
    ['Plank', 'AB:deep core', '~shoulders', 1, 'bw', 'abs', '30-60s', 'W1 S1 L1'],
    ['Weighted-Vest Plank', 'AB:deep core', '~shoulders', 1, 'bw,vest', 'abs', '30-45s', 'W1 S1 L1'],
    ['Side Plank', 'AB:obliques', '~glute med,~shoulders', 1, 'bw', 'abs', '20-40s', 'S1 W1'],
    ['Reverse Crunch', 'AB:abs (lower)', '', 1, 'bw', 'abs', '12-20', 'L1 H1'],
    ['Dead Bug', 'AB:deep core', '', 1, 'bw', 'abs', '10-15', ''],
    ['Bird Dog', 'AB:deep core', '~spinal erectors,~glutes', 1, 'bw', 'abs', '10-15', 'W1 K1'],
    ['Bicycle Crunch', 'AB:abs and obliques', '', 1, 'bw', 'abs', '20-30', 'N1 L1'],
    ['Pallof Press', 'AB:obliques (anti-rotation)', '~shoulders', 1, 'band', 'abs', '10-12', ''],
    ['Cable Woodchop', 'AB:obliques', '~shoulders', 1, 'cable', 'abs', '10-15', 'L1'],
    ['Dumbbell Russian Twist', 'AB:obliques', '', 1, 'db', 'abs', '16-24', 'L2'],
    ['Kettlebell Halo', 'AB:obliques', 'SH:side delts', 1, 'kb', 'abs', '8-12', 'S1 N1'],
    ['Barbell Rollout', 'AB:abs', '~lats,~shoulders', 1, 'bb', 'abs', '8-12', 'L2 S2 W1']
  ];
  function quality(need) {                                               // 1 = a real gym / free-weight lift, 2 = an improvised version (bands, body weight, ankle weights)
    var real = false, i;
    for (i = 0; i < need.length; i++) if (/^(bb|db|kb|cable|pullup|dip)$|^mch:/.test(need[i])) real = true;
    return real ? 1 : 2;
  }
  function parseMu(x) {                                                  // 'CH:upper chest' -> {g:'CHEST', d:'upper chest', w:1};  'SH:rear delts*.25' -> a helper that counts a quarter set;  '~erectors' -> {st:'erectors'} (listed only)
    x = String(x).trim();
    if (x.charAt(0) === '~') return { st: x.slice(1) };
    var wt = x.split('*'), p = wt[0].split(':');
    return { g: ABBR[p[0]], d: p[1] || '', w: wt[1] ? parseFloat(wt[1]) : 0.5 };
  }
  function parseStr(s) { var o = {}, m, re = /([NSEWULHKA])([123])/g; while ((m = re.exec(s || ''))) o[m[1]] = +m[2]; return o; }
  function mkDef(r) {
    var need = r[4] ? r[4].split(',') : [], pm = parseMu(r[1]), helpers = [], stab = [];
    (r[2] ? r[2].split(',') : []).forEach(function (x) { var p = parseMu(x); if (p.st) stab.push(p.st); else helpers.push(p); });
    return { name: r[0], m: pm.g, md: pm.d, s: helpers.map(function (h) { return h.g; }), sw: helpers.map(function (h) { return h.w; }), sx: helpers, st: stab, t: r[3], need: need, role: r[5], reps: r[6], q: quality(need), str: parseStr(r[7]) };
  }
  var LIB = L.map(mkDef);

  // ---- names that only the ready-made programs use (the books' own wording: BLS, TLS, calisthenics ladders). The same lift as a catalog entry = an alias that copies it; a lift that has no catalog twin = a row.
  // Every one is flagged prog: true, so the generator never picks it or offers it as a swap (what it makes today stays exactly as it was), but byName / the muscle tables / analytics all know it.
  var PROG_ALIAS = [
    ['Barbell Squat', 'Barbell Back Squat'], ['Lat Pulldown (Medium-Grip)', 'Lat Pulldown'], ['Lat Pulldown (Close-Grip)', 'Lat Pulldown'], ['Close-Grip Lat Pulldown', 'Lat Pulldown'],
    ['Alternating Dumbbell Curl', 'Dumbbell Curl'], ['Seated Dumbbell Press', 'Dumbbell Shoulder Press'], ['Dumbbell Side Lateral Raise', 'Dumbbell Lateral Raise'], ['Side Lateral Raise', 'Dumbbell Lateral Raise'],
    ['Dumbbell Rear Lateral Raise', 'Bent-Over Dumbbell Rear Delt Fly'], ['Bent-Over Rear Delt Raise', 'Bent-Over Dumbbell Rear Delt Fly'], ['Dumbbell Rear Delt Row', 'Bent-Over Dumbbell Rear Delt Fly'],
    ['Barbell Rear Delt Row', 'Bent-Over Dumbbell Rear Delt Fly'], ['Seated Triceps Press', 'Overhead Dumbbell Extension'], ['Leg Curl', 'Leg Curl Machine'],
    ['Dumbbell Lunge (Walking or In-Place)', 'Dumbbell Walking Lunge'], ['Dumbbell Lunge (In-Place)', 'Dumbbell Walking Lunge'], ['Seated Cable Row (Close-Grip)', 'Seated Cable Row'], ['Seated Cable Row (Wide-Grip)', 'Seated Cable Row'],
    ['Lying Triceps Extension ("Skullcrusher")', 'Skull Crusher'], ['Dumbbell Hammer Curl', 'Hammer Curl'], ['Seated Barbell Overhead Press', 'Standing Barbell Overhead Press'], ['Seated Barbell Military Press', 'Standing Barbell Overhead Press'],
    ['Barbell Front Squat', 'Front Squat'], ['Dumbbell Bulgarian Split Squat', 'Bulgarian Split Squat'], ['Dip', 'Chest Dips'], ['Dips', 'Chest Dips'], ['E-Z Bar Curl', 'Barbell Curl'], ['Arnold Dumbbell Press', 'Arnold Press'],
    ['Machine Reverse Fly', 'Reverse Pec Deck'], ['Single Leg Split Squat (Dumbbell)', 'Dumbbell Split Squat'], ['Two-Arm Dumbbell Row', 'One-Arm Dumbbell Row'], ['Flat Bench Press', 'Barbell Bench Press'],
    ['Incline Bench Press', 'Incline Barbell Bench Press'], ["Captain's Chair Leg Raise", 'Hanging Leg Raise'], ['Air Bicycles', 'Bicycle Crunch'], ['Barbell Lunge', 'Barbell Reverse Lunge'], ['Dumbbell Front Squat', 'Dumbbell Goblet Squat'],
    ['Dumbbell Preacher Curl', 'Preacher Curl'], ['EZ-Bar Preacher Curl', 'Preacher Curl'], ['Close-Grip Dumbbell Bench Press', 'Close-Grip Bench Press']
  ];
  var PROG_ROWS = [
    ['Barbell Upright Row', 'SH:side delts', 'BK:upper traps,BI:biceps*.25', 2, 'bb', 'lat', '8-12', 'S2 W2']
  ];
  var BYNAME = {}, PROGONLY = {}; LIB.forEach(function (d) { BYNAME[d.name.toLowerCase()] = d; });
  var HIDDEN = { 'dip': 1, 'dips': 1 };                                  // names the muscle tables resolve by the logged muscle ("Dips" under Triceps = Triceps Dips), so they stay out of byName
  function addProg(d) { d.prog = true; if (HIDDEN[d.name.toLowerCase()]) PROGONLY[d.name.toLowerCase()] = d; else { LIB.push(d); BYNAME[d.name.toLowerCase()] = d; } }
  PROG_ALIAS.forEach(function (a) { var b = BYNAME[a[1].toLowerCase()], d, k; if (!b) throw new Error('prog alias base missing: ' + a[1]); d = {}; for (k in b) d[k] = b[k]; d.name = a[0]; d.alias = b.name; addProg(d); });
  PROG_ROWS.forEach(function (r) { addProg(mkDef(r)); });
  function defOf(n) { var k = String(n || '').trim().toLowerCase(); return BYNAME[k] || PROGONLY[k] || null; }      // the generator's / programs' lookup (byName plus the hidden program names)
  function byName(n) { return BYNAME[String(n || '').trim().toLowerCase()] || null; }
  function describe(d) {                                                 // what an exercise works, in words: {main, helps[], stabilises[]}
    return { main: d.md || MNAME[d.m].toLowerCase(), helps: d.sx.map(function (x) { return x.d || MNAME[x.g].toLowerCase(); }), stabilises: d.st.slice() };
  }

  // when a role has nothing for the equipment / injuries, these roles can stand in for it (in this order)
  var FB = { ipress: ['hpress'], hpress: ['ipress'], deadlift: ['hinge', 'hip'], hinge: ['hip', 'legcurl'], vpull: ['hrow', 'bkiso'], hrow: ['vpull', 'bkiso'], ext: ['tripress'], tripress: ['ext'], hip: ['gluteiso'], gluteiso: ['hip'],
    fly: ['hpress'], bkiso: ['hrow', 'vpull'], lat: ['rear'], rear: ['lat'], squat: ['lunge'], lunge: ['squat'], vpress: ['lat'], legext: ['squat'] };
  var ROLES_FOR = {
    CHEST: ['fly', 'ipress', 'hpress'], BACK: ['hrow', 'vpull', 'bkiso'], SHOULDERS: ['lat', 'rear', 'vpress'], BICEPS: ['curl'], TRICEPS: ['ext', 'tripress'], QUADS: ['legext', 'squat', 'lunge'],
    HAMSTRINGS: ['legcurl', 'hinge'], GLUTES: ['gluteiso', 'hip'], CALVES: ['calf'], CORE: ['abs']
  };
  var ROLE_NAME = { squat: 'a squat', lunge: 'a single-leg lift', hinge: 'a hip hinge', deadlift: 'a deadlift', hip: 'a hip thrust / bridge', gluteiso: 'a glute isolation lift', legcurl: 'a leg curl', legext: 'a leg extension', calf: 'a calf raise',
    hpress: 'a flat press', ipress: 'an incline press', fly: 'a chest fly', hrow: 'a row', vpull: 'a pulldown / pull-up', bkiso: 'a back isolation lift', vpress: 'an overhead press', lat: 'a lateral raise', rear: 'a rear-delt lift',
    curl: 'a biceps curl', ext: 'a triceps extension', tripress: 'a triceps press', abs: 'an abs exercise' };
  var ROLE_MU = {};
  LIB.forEach(function (d) { if (!ROLE_MU[d.role]) ROLE_MU[d.role] = d.m; });

  // ------------------------------------------------------------------ the splits
  function S(role, sets) { return { role: role, sets: sets }; }
  var RECIPES = {
    fullA: ['Full Body A', [S('squat', 3), S('hpress', 3), S('hrow', 3), S('hinge', 3), S('vpress', 2), S('curl', 2), S('ext', 2), S('calf', 2), S('abs', 2)]],
    fullB: ['Full Body B', [S('deadlift', 3), S('ipress', 3), S('vpull', 3), S('lunge', 3), S('lat', 3), S('ext', 2), S('curl', 2), S('calf', 2), S('abs', 2)]],
    fullC: ['Full Body C', [S('squat', 3), S('hpress', 3), S('hrow', 3), S('hip', 3), S('vpress', 2), S('curl', 2), S('ext', 2), S('calf', 2), S('abs', 2)]],
    upperA: ['Upper Body A', [S('hpress', 4), S('hrow', 3), S('vpress', 3), S('vpull', 3), S('lat', 3), S('curl', 3), S('ext', 3)]],
    upperB: ['Upper Body B', [S('ipress', 4), S('vpull', 3), S('hrow', 3), S('vpress', 3), S('rear', 3), S('ext', 3), S('curl', 3)]],
    lowerA: ['Lower Body A', [S('squat', 4), S('hinge', 3), S('lunge', 3), S('legcurl', 3), S('calf', 4), S('abs', 3)]],
    lowerB: ['Lower Body B', [S('deadlift', 3), S('squat', 3), S('hip', 3), S('legext', 3), S('calf', 4), S('abs', 3)]],
    pushA: ['Push', [S('hpress', 4), S('vpress', 3), S('ipress', 3), S('lat', 3), S('ext', 3), S('fly', 2)]],
    pullA: ['Pull', [S('deadlift', 3), S('vpull', 3), S('hrow', 3), S('rear', 3), S('curl', 3), S('curl', 2)]],
    legsA: ['Legs', [S('squat', 4), S('hinge', 3), S('lunge', 3), S('legcurl', 3), S('legext', 2), S('calf', 4), S('abs', 3)]],
    pushB: ['Push', [S('ipress', 4), S('hpress', 3), S('tripress', 3), S('lat', 3), S('fly', 2)]],
    pullB: ['Pull', [S('hrow', 3), S('vpull', 3), S('rear', 2), S('curl', 3), S('curl', 2)]],
    legsB: ['Legs', [S('squat', 4), S('hip', 3), S('hinge', 3), S('legcurl', 3), S('calf', 4), S('abs', 3)]],
    extra: ['Core, Calves & Weak Spots', [S('abs', 3), S('calf', 4), S('lat', 3)]]
  };
  var SPLITS = {
    1: ['fullA'], 2: ['fullA', 'fullB'], 3: ['fullA', 'fullB', 'fullC'], 4: ['upperA', 'lowerA', 'upperB', 'lowerB'], 5: ['upperA', 'lowerA', 'pushA', 'pullA', 'legsA'],
    6: ['pushA', 'pullA', 'legsA', 'pushB', 'pullB', 'legsB'], 7: ['pushA', 'pullA', 'legsA', 'pushB', 'pullB', 'legsB', 'extra']
  };
  var VARIANT = { fullB: 1, fullC: 2, upperB: 1, lowerB: 1, pushB: 1, pullB: 1, legsB: 1 };          // B / C days use a higher rep range for the heavy lifts
  var UPPER = ['CHEST', 'BACK', 'SHOULDERS', 'BICEPS', 'TRICEPS'], LOWER = ['QUADS', 'HAMSTRINGS', 'GLUTES', 'CALVES', 'CORE'];
  var DAYMU = {                                                                                        // which muscles may get extra work on a day (an "Upper Body" day never gets leg curls added); full body days take anything
    upperA: UPPER, upperB: UPPER, lowerA: LOWER, lowerB: LOWER, legsA: LOWER, legsB: LOWER, pushA: ['CHEST', 'SHOULDERS', 'TRICEPS', 'CORE'], pushB: ['CHEST', 'SHOULDERS', 'TRICEPS', 'CORE'],
    pullA: ['BACK', 'BICEPS', 'SHOULDERS', 'CORE'], pullB: ['BACK', 'BICEPS', 'SHOULDERS', 'CORE'], extra: ['CORE', 'CALVES', 'SHOULDERS', 'BICEPS', 'TRICEPS']
  };
  var SPLITNAME = { 1: 'Full body', 2: 'Full body x2', 3: 'Full body x3', 4: 'Upper / lower x2', 5: 'Upper / lower + push / pull / legs', 6: 'Push / pull / legs x2', 7: 'Push / pull / legs x2 + a core and weak-spot day' };

  // ------------------------------------------------------------------ weekdays
  var PRESET = { 1: [3], 2: [1, 4], 3: [1, 3, 5], 4: [1, 3, 5, 6], 5: [1, 2, 4, 5, 6], 6: [1, 2, 3, 4, 5, 6], 7: [1, 2, 3, 4, 5, 6, 0] };
  function wdOrder(d) { return d === 0 ? 7 : d; }                         // Monday first
  function sortDays(a) { return a.slice().sort(function (x, y) { return wdOrder(x) - wdOrder(y); }); }
  function gaps(days) {                                                  // rest-day gaps around the week
    var d = sortDays(days).map(wdOrder), g = [], i;
    for (i = 0; i < d.length; i++) g.push(((d[(i + 1) % d.length] - d[i] + 7) % 7) || 7);
    return g;
  }
  function evenness(days) {                                              // { even, tip } - "try to spread your days evenly through the week"
    var n = days.length;
    if (n < 2 || n > 6) return { even: true, tip: '' };
    var g = gaps(days), mx = Math.max.apply(null, g), mn = Math.min.apply(null, g);
    if (mx - mn <= 1) return { even: true, tip: 'Nicely spread out.' };
    return { even: false, tip: 'Tip: these days are bunched up (' + mx + ' days between two of them, ' + mn + ' between others). ' + sortDays(PRESET[n]).map(function (d) { return WD[d]; }).join(' / ') + ' spreads ' + n + ' days more evenly.' };
  }

  // ------------------------------------------------------------------ small helpers
  function has(eq, def) { var i; for (i = 0; i < def.need.length; i++) if (!eq[def.need[i]]) return false; return true; }
  function targetText(def, variant, P) {                                 // P (a goal profile, see sic-goals.js) may replace the rep range of a tier; B / C days still bump the heavy ranges
    var r = def.reps, sec = /s$/.test(r), m = /^(\d+)-(\d+)/.exec(r), lo = +m[1], hi = +m[2], t = P && P.reps && P.reps[def.t], bump = P && P.bump != null ? P.bump : 2;
    if (!sec && t) { lo = t[0]; hi = t[1]; }
    if (!sec && def.t >= 2 && lo <= 8 && variant > 0) { lo += bump * variant; hi += bump * variant; }
    return lo + '-' + hi + (sec ? ' Sec' : ' Reps');
  }
  function weeklyOf(days, directOnly) {                                  // sets per muscle per week: a set counts 1 for its main muscle and 1/2 for each helper muscle
    var w = {}, i, j, k, e;
    MU.forEach(function (m) { w[m] = 0; });
    for (i = 0; i < days.length; i++) for (j = 0; j < days[i].ex.length; j++) {
      e = days[i].ex[j]; w[e.def.m] += e.n;
      if (directOnly) continue;
      for (k = 0; k < e.def.s.length; k++) w[e.def.s[k]] += e.n * e.def.sw[k];
    }
    return w;
  }
  function restOf(def, P) {                                              // BLS: 2-4 minutes between heavy sets; Pyramid: at least ~2.5 min between compound lifts and ~1.5 min for smaller muscles
    var q = P && P.rest, lo;
    if (q) {                                                             // a goal profile's own rest times: { h: heavy compound, t3, t2, t1 }
      if (def.t === 3) { lo = P.reps && P.reps[3] ? P.reps[3][0] : +/^(\d+)/.exec(def.reps)[1]; return lo <= 8 ? q.h : q.t3; }
      return def.t === 2 ? q.t2 : q.t1;
    }
    if (def.t === 3) return /^[1-8]-/.test(def.reps) ? 180 : 150;
    return def.t === 2 ? 120 : 90;
  }
  function workOf(def, P) { var w = P && P.work; return w ? w[def.t] : (def.t === 3 ? 50 : 40); }
  function secs(day, P) {                                                   // estimated length of a workout in seconds (work + rest + moving about)
    var t = 300, ex = day.ex, seen = {}, i, a, b, j;
    for (i = 0; i < ex.length; i++) {
      a = ex[i];
      if (a.pair) {
        if (seen[a.pair]) continue;
        seen[a.pair] = 1; b = null;
        for (j = i + 1; j < ex.length; j++) if (ex[j].pair === a.pair) { b = ex[j]; break; }
        if (b) { t += 90 + Math.min(a.n, b.n) * (workOf(a.def, P) + workOf(b.def, P) + 90) + Math.abs(a.n - b.n) * (workOf(a.n > b.n ? a.def : b.def, P) + restOf(a.def, P)); continue; }
      }
      t += 45 + (a.warm ? 70 : 0) + (a.drop ? 60 : 0) + a.n * (workOf(a.def, P) + (a.light ? 45 : restOf(a.def, P)));      // (light leg touches are easy sets with short rests)
    }
    return t;
  }
  var secsBase = secs;

  // ------------------------------------------------------------------ goal profiles
  // A profile is plain data made by sic-goals.js:  { key, min, max, lo:{MUSCLE:n}, hi:{MUSCLE:n}, share:{MUSCLE:0-1}, goal:{level:n}, soft:{level:n}, reps:{3:[lo,hi],2:[..],1:[..]}, bump,
  //   rest:{h,t3,t2,t1}, work:{3,2,1}, maxEx, recipes:{fullA:['label',[['squat',3],...]]}, splits:{D:[keys]}, splitName:{D:'name'} }.  No profile = the original build-muscle behaviour, unchanged.
  var DEF_P = { key: 'muscle', min: MIN, max: MAX, lo: {}, hi: {}, share: {}, goal: null, soft: null, reps: null, bump: 2, rest: null, work: null, maxEx: 9, recipes: null, splits: null, splitName: null };
  function profOf(p) {
    var P = {}, k;
    if (!p || typeof p !== 'object') return DEF_P;
    for (k in DEF_P) P[k] = p[k] != null ? p[k] : DEF_P[k];
    P.key = p.key || 'muscle';
    if (p.recipes) { P.recipes = {}; Object.keys(p.recipes).forEach(function (key) { P.recipes[key] = [p.recipes[key][0], p.recipes[key][1].map(function (x) { return S(x[0], x[1]); })]; }); }
    return P;
  }

  // ------------------------------------------------------------------ what a set of options allows (shared by the generator and by swapping an exercise in a finished plan)
  function ctxOf(o) {
    o = o || {};
    var days = sortDays((o.days || []).filter(function (d, i, a) { return d >= 0 && d <= 6 && a.indexOf(d) === i; })), D = days.length;
    var X = { days: days, D: D, seed: o.seed | 0, cap: (o.maxMin || 90) * 60, P: profOf(o.profile), eq: {}, lvl: {}, areaOf: {}, skipM: {}, skipTxt: [], all: [], pool: [], error: '' }, lvl = X.lvl, areaOf = X.areaOf, skipM = X.skipM, skipTxt;
    if (D < 1 || D > 7) { X.error = 'Pick between 1 and 7 days a week.'; return X; }
    (o.equip || []).forEach(function (t) { X.eq[t] = 1; });
    AREAS.forEach(function (a) { var v = o.injuries && o.injuries[a.id]; areaOf[a.code] = a; if (v === 'avoid' || v === 'easy') lvl[a.code] = v; });
    (o.avoidMuscles || []).forEach(function (g) { if (MU.indexOf(g) >= 0) skipM[g] = 1; });
    skipTxt = X.skipTxt = (o.skip || []).map(function (s) { return String(s).trim().toLowerCase(); }).filter(function (s) { return s.length > 1; });
    X.all = LIB.filter(function (d) { return !d.prog && has(X.eq, d); });         // (prog: entries that only ready-made programs use are never picked by the generator or offered as a swap)
    if (!X.all.length) { X.error = 'Tick at least one kind of equipment (Body weight exercises needs nothing but you).'; return X; }

    // what the injuries / problem areas allow
    X.banned = function (d) {                                            // area codes (or 'muscle' / 'skip') that rule an exercise out
      var why = [], c, st;
      for (c in lvl) { st = d.str[c] || 0; if ((lvl[c] === 'avoid' && st >= 2) || (lvl[c] === 'easy' && st >= 3)) why.push(c); }
      if (skipM[d.m]) why.push('muscle');
      skipTxt.forEach(function (s) { if (d.name.toLowerCase().indexOf(s) >= 0 && why.indexOf('skip') < 0) why.push('skip'); });
      return why;
    };
    X.strain = function (d) {                                            // how hard an exercise is on the protected areas (lower is better)
      var p = 0, c, st;
      for (c in lvl) { st = d.str[c] || 0; p += lvl[c] === 'avoid' ? st * 2 : (st >= 2 ? st * 2 : st); }
      d.s.forEach(function (g) { if (skipM[g]) p += 3; });
      return p;
    };
    X.pool = X.all.filter(function (d) { return !X.banned(d).length; });
    if (!X.pool.length) X.error = 'Nothing in your equipment list is left once your injuries are taken into account. Tick more equipment or ease the injury settings.';
    return X;
  }
  function allowsDay(day, m) { return !day.mu || day.mu.indexOf(m) >= 0; }

  // ------------------------------------------------------------------ the generator
  // options: { days:[0-6], equip:[tokens], seed, maxMin (45-90), level:'beginner'|'intermediate'|'advanced', injuries:{areaId:'avoid'|'easy'}, avoidMuscles:['CHEST'...],
  //            skip:['exercise words'], supersets:false, dropsets:false, legTouch:false (true = a couple of easy leg lifts on days with no leg work) }
  // Light leg work (legTouch) may use up a little time on a day, but never a muscle's weekly minimum: the plan is built without it first, and the version with it is only kept when
  // every muscle that reaches its minimum without the leg work still does with it. Tried in order: the leg work planned before the volume top-up (its days keep room for it),
  // then planned after (an ordinary isolation lift makes way where a day is full), then none.
  function starved(X, a, b) {                                             // true when a muscle the person wants sits under its weekly minimum in b and lower than it was in a
    var i, m, lo;
    for (i = 0; i < MU.length; i++) {
      m = MU[i]; if (X.skipM[m]) continue;
      lo = X.P.lo[m] != null ? X.P.lo[m] : X.P.min;
      if (b[m] < lo - 1e-9 && b[m] < a[m] - 1e-9) return true;
    }
    return false;
  }
  function generate(o) {
    o = o || {};
    if (!o.legTouch) return build(o, 0);
    var X = ctxOf(o), base, r, t;
    if (X.error) return { ok: false, error: X.error };
    base = build(o, 0);
    for (t = 1; t <= 2; t++) { r = build(o, t); if (r.ok && !starved(X, base.weekly, r.weekly)) return r; }
    return base;
  }
  // touch: 0 = no leg work, 1 = light leg work planned before the volume top-up (and again after it for a day that was full), 2 = only after the volume is set
  function build(o, touch) {
    var X = ctxOf(o);
    if (X.error) return { ok: false, error: X.error };
    var days = X.days, D = X.D, seed = X.seed, cap = X.cap, lvl = X.lvl, areaOf = X.areaOf, skipM = X.skipM, all = X.all, pool = X.pool, banned = X.banned, strain = X.strain;
    var lv = LEVELS[o.level] || LEVELS.beginner, SUP = !!o.supersets, DROP = !!o.dropsets;
    var P = X.P, MIN = P.min, MAX = P.max, lvKey = LEVELS[o.level] ? o.level : 'beginner', lvGoal = P.goal ? P.goal[lvKey] : lv.goal, lvSoft = P.soft ? P.soft[lvKey] : lv.soft;   // (a goal profile can move the weekly-set bounds; MIN / MAX here shadow the library-wide defaults)
    function minOf(m) { return P.lo[m] != null ? P.lo[m] : MIN; }
    function maxOf(m) { return P.hi[m] != null ? P.hi[m] : MAX; }
    function goalOf(m, g) { var sh = P.share[m]; if (sh == null && P.lo[m] != null && P.lo[m] < MIN) sh = P.lo[m] / MIN; if (sh != null) g = Math.round(g * sh); return Math.max(minOf(m), Math.min(maxOf(m), g)); }
    var secs = function (d) { return secsBase(d, P); };
    var minC = P.max < DEF_P.max ? 2 : 3;                                 // fewest sets a compound lift is trimmed to (2 only when a goal profile lowers the weekly maximum)
    var used = {}, skipped = {}, swaps = [], plan = [], pairNo = 0, k = 0, nextI = 100, ix;

    // ---- picking exercises: gentlest on the protected areas first, then real lifts over improvised ones, then the least used, rotating through equal alternatives so the week does not repeat itself
    function namesIn(day) { var m = {}; day.ex.forEach(function (e) { m[e.def.name] = 1; }); return m; }
    function ranked(list, role, taken, only, careful) {
      var c = list.filter(function (d) { return d.role === role && !taken[d.name] && (!only || d.m === only); }), p, q, min;
      if (!c.length) return null;
      if (careful) { p = Math.min.apply(null, c.map(strain)); c = c.filter(function (d) { return strain(d) <= p + 2; }); }   // a small difference in strain does not outweigh a real lift
      q = Math.min.apply(null, c.map(function (d) { return d.q; }));
      c = c.filter(function (d) { return d.q === q; });                  // real lifts beat improvised ones
      if (careful) { p = Math.min.apply(null, c.map(strain)); c = c.filter(function (d) { return strain(d) === p; }); }
      min = Math.min.apply(null, c.map(function (d) { return used[d.name] || 0; }));
      return c.filter(function (d) { return (used[d.name] || 0) === min; });
    }
    function swapNote(ref, choice) {                                     // "the first choice was ruled out / is harder on your <area>"
      var areas = [], why = banned(ref), c;
      why.forEach(function (x) { if (areaOf[x]) areas.push(areaOf[x].label.toLowerCase()); });
      if (why.indexOf('skip') >= 0) areas.push('your skip list');
      if (why.indexOf('muscle') >= 0) areas.push('the muscle you are avoiding');
      if (!areas.length) for (c in lvl) if ((ref.str[c] || 0) > (choice.str[c] || 0)) areas.push(areaOf[c].label.toLowerCase());
      if (!areas.length) return;
      if (!swaps.some(function (s) { return s.from === ref.name && s.to === choice.name; })) swaps.push({ from: ref.name, to: choice.name, areas: areas });
    }
    function pick(role, day, only) {
      var chain = [role].concat(FB[role] || []), taken = namesIn(day), r, ties, rties, ref = null, choice = null, i;
      for (r = 0; r < chain.length && !ref; r++) { rties = ranked(all, chain[r], taken, only, false); if (rties) ref = rties[seed === 0 ? 0 : (seed + k) % rties.length]; }
      for (r = 0; r < chain.length; r++) {
        ties = ranked(pool, chain[r], taken, only, true);
        if (!ties) continue;
        choice = ties[seed === 0 ? 0 : (seed + k) % ties.length]; k++;
        break;
      }
      if (choice && ref && ref.name !== choice.name && (banned(ref).length || strain(choice) < strain(ref))) swapNote(ref, choice);
      return choice;
    }
    function mk(def, n) { return { def: def, n: n, warm: 0, drop: 0, pair: 0, i: nextI++, slot: slotOf(def), orig: def.name }; }
    function commit(def) { used[def.name] = (used[def.name] || 0) + 1; }

    // ---- pairs (Super sets) are only used when the user asked for them; always two exercises with the same number of sets
    function partner(day, e) { var j; if (!e.pair) return null; for (j = 0; j < day.ex.length; j++) if (day.ex[j] !== e && day.ex[j].pair === e.pair) return day.ex[j]; return null; }
    function unpair(day, e) { var m = partner(day, e); e.pair = 0; if (m) m.pair = 0; }
    function setSets(day, e, n) { var m = partner(day, e); e.n = n; if (m) m.n = n; }
    function remove(day, e) { unpair(day, e); day.ex.splice(day.ex.indexOf(e), 1); }
    function fixPairs(day) { day.ex.forEach(function (e) { if (e.pair && !partner(day, e)) e.pair = 0; }); }

    // ---- order: the biggest, most taxing lift first, isolation last; a pair stays together
    function order(day) {
      var by = {}, units = [], flat = [], iso = 0, x;
      fixPairs(day);
      day.ex.forEach(function (e) {
        if (e.pair && by[e.pair]) { by[e.pair].m.push(e); return; }
        var u = { m: [e] }; if (e.pair) by[e.pair] = u; units.push(u);
      });
      units.forEach(function (u) { u.t = Math.max.apply(null, u.m.map(function (e) { return e.def.t; })); u.i = Math.min.apply(null, u.m.map(function (e) { return e.i; })); u.l = u.m.every(function (e) { return e.light; }) ? 1 : 0; });
      units.sort(function (a, b) { return (b.t - a.t) || (a.l - b.l) || (a.i - b.i); });          // (light leg touches go last: they are the easy finishers)
      units.forEach(function (u) { u.m.sort(function (a, b) { return a.i - b.i; }).forEach(function (e) { flat.push(e); }); });
      day.ex = flat;
      flat.forEach(function (e, n) { e.i = n; e.warm = 0; e.drop = 0; });
      if (flat.length && flat[0].def.t >= 2 && !flat[0].pair) flat[0].warm = 1;       // a warm-up set before the first compound lift
      if (DROP) for (x = flat.length - 1; x > 0 && iso < 2; x--) if (flat[x].def.t === 1 && !flat[x].pair && !flat[x].light && flat[x].n >= 2) { flat[x].drop = 1; iso++; }   // drop sets (only when asked for): the last set of the final accessory lifts
    }

    function weekly() { return weeklyOf(plan); }
    function tooLong(day) { return secs(day) > cap - (DROP ? 60 : 0); }    // (drop sets add a minute each: a minute is held back for one that may still be added)
    function grewPastMax(before, after) { var i; for (i = 0; i < MU.length; i++) if (after[MU[i]] > maxOf(MU[i]) && after[MU[i]] > before[MU[i]]) return true; return false; }
    function snap(day) { return day.ex.map(function (e) { return { e: e, n: e.n, pair: e.pair, warm: e.warm, drop: e.drop, i: e.i }; }); }
    function restore(day, sn) { day.ex = sn.map(function (x) { x.e.n = x.n; x.e.pair = x.pair; x.e.warm = x.warm; x.e.drop = x.drop; x.e.i = x.i; return x.e; }); }

    // two isolation lifts for different muscles back to back as a Super pair (saves rest time) - ONLY with supersets switched on; returns false when nothing is left to pair
    function pairUp(day) {
      if (!SUP) return false;
      var iso = day.ex.filter(function (e) { return e.def.t === 1 && !e.pair && !e.light; }), i, j, a, b, base = secs(day), best = null, bestT = base, sn, t, n;
      if (DROP && iso.length < 3) return false;                           // drop sets need an accessory lift that is not in a pair
      for (i = 0; i < iso.length; i++) for (j = i + 1; j < iso.length; j++) {
        a = iso[i]; b = iso[j]; if (a.def.m === b.def.m) continue;
        sn = snap(day); n = Math.max(a.n, b.n); a.pair = b.pair = 99; a.n = b.n = n; t = secs(day); restore(day, sn);
        if (t < bestT) { bestT = t; best = [a, b, n]; }
      }
      if (!best) return false;
      pairNo++; best[0].pair = best[1].pair = pairNo; best[0].n = best[1].n = best[2];
      return true;
    }
    // bring a day under the time limit: (pair isolation lifts if allowed), then take sets away (isolation first), then the last isolation lifts
    function squeeze(day) {
      var guard = 0, j, e, best;
      while (tooLong(day) && guard++ < 150) {
        if (pairUp(day)) continue;
        best = null;
        for (j = 0; j < day.ex.length; j++) { e = day.ex[j]; if (e.def.t === 1 && e.n > 2 && (!best || e.n > best.n)) best = e; }
        if (best) { setSets(day, best, best.n - 1); continue; }
        for (j = 1; j < day.ex.length; j++) { e = day.ex[j]; if (e.def.t >= 2 && e.n > minC && (!best || e.n > best.n)) best = e; }
        if (best) { best.n--; continue; }
        for (j = day.ex.length - 1; j > 0; j--) if (day.ex[j].def.t === 1) { best = day.ex[j]; break; }
        if (!best) break;
        remove(day, best);
      }
    }

    // ---- 1. the base recipe for every day
    for (ix = 0; ix < D; ix++) {
      (function (key, wd) {
        var rec = (P.recipes && P.recipes[key]) || RECIPES[key], day = { weekday: wd, key: key, label: rec[0], variant: VARIANT[key] || 0, mu: DAYMU[key] || null, ex: [] };
        rec[1].forEach(function (sl) {
          var def = pick(sl.role, day), e;
          if (!def) { skipped[sl.role] = 1; return; }
          e = mk(def, sl.sets); commit(def); day.ex.push(e);
        });
        plan.push(day);
      })(((P.splits && P.splits[D]) || SPLITS[D])[ix], days[ix]);
    }
    plan.forEach(order);
    plan.forEach(squeeze);

    // ---- 2. never above MAX sets a week: first take sets off, then drop lifts, from where it hurts the other muscles least
    function trimMax() {
      var guard = 0, w, did, m, i, j, e, best, bestH, h;
      do {
        did = false; w = weekly();
        for (m = 0; m < MU.length && !did; m++) {
          if (w[MU[m]] <= maxOf(MU[m])) continue;
          best = null; bestH = 1e9;
          for (i = 0; i < plan.length; i++) for (j = 0; j < plan[i].ex.length; j++) {
            e = plan[i].ex[j];
            if (e.def.m !== MU[m] && e.def.s.indexOf(MU[m]) < 0) continue;
            if (e.n <= (e.def.t === 1 ? 2 : minC)) continue;              // never below 2 sets (isolation) / 3 sets (compound; 2 under a low-volume goal profile)
            h = e.def.t * 10 + (e.def.m === MU[m] ? 0 : 5) - e.n * 0.1;   // isolation first, direct work before helper work, the biggest set count first
            e.def.s.concat([e.def.m]).forEach(function (m2) { if (m2 !== MU[m] && w[m2] - 0.5 < minOf(m2)) h += 100; });
            if (h < bestH) { bestH = h; best = { e: e, day: plan[i] }; }
          }
          if (best) { if (best.e.pair) unpair(best.day, best.e); best.e.n--; did = true; break; }
          for (i = 0; i < plan.length && !did; i++) for (j = plan[i].ex.length - 1; j > 0 && !did; j--) {   // nothing left to trim: drop an isolation lift
            e = plan[i].ex[j];
            if (e.def.t === 1 && e.def.m === MU[m]) { remove(plan[i], e); did = true; }
          }
        }
      } while (did && guard++ < 400);
    }
    trimMax();
    if (touch === 1) { touchLegs(X, plan, seed); plan.forEach(order); }  // (opt-in: easy leg lifts on days with no leg work are planned BEFORE the volume top-up, so those days keep room for them)

    // ---- 3. volume: top every muscle up to MIN, then to the level's goal (beginner 10-12, intermediate 13-15, advanced 16-20) as far as the time allows, never past MAX
    function attempt(day, fn) {                                           // do fn(); keep it when the day still fits (pairing isolation lifts if it has to and may), else put everything back
      var sn = snap(day), before = weekly(), g = 0;
      fn();
      while (tooLong(day) && g++ < 6) if (!pairUp(day)) break;
      if (!tooLong(day) && !grewPastMax(before, weekly())) { order(day); return true; }
      restore(day, sn); return false;
    }
    function allows(day, m) { return allowsDay(day, m); }
    function addOne(m, only) {                                            // one more set / lift for muscle m (on one day when `only` is given): isolation work first, compounds only as a last resort (never more than 4 sets)
      var list = (only ? [only] : plan).filter(function (d) { return allows(d, m); }).sort(function (a, b) { return secs(a) - secs(b); }), stage, i, j, day, c, def, r, best, ne;
      function more(b, d) { return attempt(d, function () { setSets(d, b, b.n + 1); }); }
      function put(n, d) { return attempt(d, function () { d.ex.push(n); }); }
      for (stage = 0; stage < 5; stage++) {
        for (i = 0; i < list.length; i++) {
          day = list[i];
          if (stage === 0 || stage === 2 || stage === 4) {                 // a) one more set on a lift that works m directly (isolation first, then compounds; a fifth isolation set only when nothing else is left)
            best = null;
            for (j = 0; j < day.ex.length; j++) { c = day.ex[j]; if (c.def.m === m && c.n < (stage === 4 ? 5 : 4) && (stage === 2 ? c.def.t > 1 : c.def.t === 1) && (stage !== 4 || c.n === 4) && (!best || c.n < best.n)) best = c; }
            if (best && more(best, day)) return true;
          } else if (day.ex.length < P.maxEx) {                            // b) a new lift for m (isolation first, then compounds)
            for (r = 0; r < ROLES_FOR[m].length; r++) {
              def = pick(ROLES_FOR[m][r], day, m);
              if (!def || (stage === 1 ? def.t !== 1 : def.t === 1)) continue;
              ne = mk(def, def.t === 1 ? 2 : 3);
              if (put(ne, day)) { commit(def); return true; }
            }
          }
        }
      }
      return false;
    }
    function wanted(m) { return !skipM[m]; }
    function topUp(aim) {                                                 // aim(m) = the weekly sets muscle m should reach
      var guard = 0, w, need, i, did;
      do {
        did = false; w = weekly();
        need = MU.filter(function (m) { return wanted(m) && w[m] < aim(m); }).sort(function (a, b) { return w[a] - w[b]; });
        for (i = 0; i < need.length; i++) if (addOne(need[i])) { did = true; break; }
      } while (did && guard++ < 400);
    }
    // a muscle still short of MIN while the days are full: on the day where it can go, take sets away from muscles that are well above MIN
    // (one at a time, never dropping anything below MIN) until the short muscle's work fits
    function takeSet(day) {
      var w = weekly(), best = null, bestS = 0, j, e, g, s, dec;
      for (j = day.ex.length - 1; j >= 1; j--) {                          // never the first lift of the day
        e = day.ex[j]; g = e.def.m;
        if (e.light) continue;
        if (e.def.t > 1 && e.n <= minC) continue;
        dec = e.def.t === 1 && e.n <= 2 ? e.n : 1;                        // a 2-set isolation lift goes away completely
        s = w[g] - dec - minOf(g);
        if (s < 0 || e.def.s.some(function (h, x) { return w[h] - e.def.sw[x] * dec < minOf(h); })) continue;
        if (!best || s > bestS) { bestS = s; best = e; }
      }
      if (!best) return false;
      if (best.def.t === 1 && best.n <= 2) remove(day, best); else { if (best.pair) unpair(day, best); best.n--; }
      return true;
    }
    function rebalance() {
      var guard = 0, did, w0, w, low, i, d, g, days, sn, x, m;
      do {
        did = false; w0 = weekly();
        low = MU.filter(function (q) { return wanted(q) && w0[q] < minOf(q); }).sort(function (a, b) { return w0[a] - w0[b]; });
        for (i = 0; i < low.length && !did; i++) {
          m = low[i];
          days = plan.filter(function (dy) { return allows(dy, m); });
          for (d = 0; d < days.length && !did; d++) {
            sn = plan.map(snap);
            for (g = 0; g < 10 && !did; g++) {
              if (addOne(m, days[d])) {
                w = weekly(); did = true;
                for (x = 0; x < MU.length; x++) if (wanted(MU[x]) && MU[x] !== m && w[MU[x]] < Math.min(minOf(MU[x]), w0[MU[x]])) did = false;   // nobody may fall below MIN because of it
                break;
              }
              if (!takeSet(days[d])) break;
            }
            if (!did) plan.forEach(function (dy, y) { restore(dy, sn[y]); });
          }
        }
      } while (did && guard++ < 60);
    }
    function toMin(m) { return minOf(m); }
    topUp(toMin); rebalance(); topUp(toMin); topUp(function (m) { return goalOf(m, lvGoal); }); topUp(function (m) { return goalOf(m, lvSoft); });
    plan.forEach(squeeze);                                                // (nothing should be left to squeeze; a safety net)
    trimMax();
    if (touch) touchLegs(X, plan, seed, true);                            // (days that were full: one isolation lift makes way for the easy leg work)
    plan.forEach(order);

    // ---- 4. report
    var inPlan = {}; plan.forEach(function (day) { day.ex.forEach(function (e) { inPlan[e.def.name] = 1; }); });
    swaps = swaps.filter(function (s) { return inPlan[s.to]; });          // (swaps noted while trying things that were then put back are dropped)
    return report(X, plan, skipped, swaps, o.level);
  }

  // ------------------------------------------------------------------ light leg touches (opt-in: the wizard's "Light leg touches" switch)
  // A hard leg day hurts most when the legs did nothing else all week. With touches on, up to two of the days that have no leg work get one or two easy isolation lifts
  // (leg curl, leg extension, calf raise, glute kickback or bridge: 2 sets of 15-20 at a weight you could lift twice as often), placed as far from the hard leg days
  // and from each other as the week allows. Never a squat, lunge, hinge or deadlift: those stay on the leg days. Returns how many days got touches.
  var LEGMU = ['QUADS', 'HAMSTRINGS', 'GLUTES', 'CALVES'];
  var TOUCH = [['legcurl', 'calf', 'gluteiso'], ['legext', 'hip', 'gluteiso', 'calf']];   // (the roles tried for the first and the second touch day; 'hip' here is only ever the body-weight Glute Bridge)
  function lightTarget(def) { return /s$/.test(def.reps) ? targetText(def, 0, null) : '15-20 Reps'; }
  function legSetsOf(day) { var n = 0; day.ex.forEach(function (e) { if (e.def.t >= 2 && LEGMU.indexOf(e.def.m) >= 0) n += e.n; }); return n; }
  function legWorkIn(day) { return day.ex.some(function (e) { return LEGMU.indexOf(e.def.m) >= 0 || e.def.role === 'deadlift' || e.def.role === 'hinge'; }); }
  function touchDays(plan) {                                              // the days that would get touches: [plan day] (empty when there is no hard leg day or no day without leg work)
    var heavy = plan.filter(function (d) { return legSetsOf(d) >= 6; }), cand = plan.filter(function (d) { return !legWorkIn(d); }), chosen = [];
    function gap(a, b) { var g = Math.abs(a - b); return Math.min(g, 7 - g); }
    function near(d) { var m = 7; heavy.concat(chosen).forEach(function (x) { m = Math.min(m, gap(d.weekday, x.weekday)); }); return m; }
    if (!heavy.length) return [];
    while (chosen.length < 2 && cand.length) {
      cand.sort(function (a, b) { return (near(b) - near(a)) || (wdOrder(a.weekday) - wdOrder(b.weekday)); });
      chosen.push(cand.shift());
    }
    return chosen.sort(function (a, b) { return wdOrder(a.weekday) - wdOrder(b.weekday); });
  }
  // trim = true (a generated plan, after its volume is set): when a day has no room, swap out the last ordinary isolation lift of that day for the light leg work,
  // as long as that lift's muscle keeps its weekly minimum. A ready-made routine never loses a lift of its own (trim = false).
  function touchLegs(X, plan, seed, trim) {
    var P = X.P, cap = X.cap, pool = X.pool.filter(function (d) { return d.t === 1 && LEGMU.indexOf(d.m) >= 0; }), use = {}, added = 0, have = 0, days;
    plan.forEach(function (d) { if (d.ex.some(function (e) { return e.light; })) have++; });
    days = touchDays(plan).slice(0, Math.max(0, 2 - have));                // (two days at most, counting any that already have it)
    function maxOf(m) { return P.hi[m] != null ? P.hi[m] : P.max; }
    function minOf(m) { return P.lo[m] != null ? P.lo[m] : P.min; }
    function grew(a, b) { var i; for (i = 0; i < MU.length; i++) if (b[MU[i]] > maxOf(MU[i]) && b[MU[i]] > a[MU[i]]) return true; return false; }
    function fewer(a, b) { var i; for (i = 0; i < MU.length; i++) if (b[MU[i]] < minOf(MU[i]) && b[MU[i]] < a[MU[i]]) return true; return false; }
    function makeRoom(day) {                                               // true when taking one isolation lift out lets the day fit, and nothing falls under its weekly minimum
      var j, x, w0 = weeklyOf(plan);
      for (j = day.ex.length - 1; j > 0; j--) {
        x = day.ex[j];
        if (x.light || x.def.t !== 1 || x.pair || LEGMU.indexOf(x.def.m) >= 0) continue;
        day.ex.splice(j, 1);
        if (!fewer(w0, weeklyOf(plan)) && secs(day, P) <= cap) return true;
        day.ex.splice(j, 0, x);
      }
      return false;
    }
    if (!days.length || !pool.length) return 0;
    plan.forEach(function (d) { d.ex.forEach(function (e) { use[e.def.name] = (use[e.def.name] || 0) + 1; }); });
    days.forEach(function (day, t) {
      var roles = TOUCH[t % 2], got = 0, per = cap >= 4500 ? 2 : 1, r, c, q, sp, u, e, before, here = {};
      day.ex.forEach(function (x) { here[x.def.name] = 1; });
      for (r = 0; r < roles.length && got < per; r++) {
        c = pool.filter(function (d) { return d.role === roles[r] && !here[d.name]; });
        if (!c.length) continue;
        q = Math.min.apply(null, c.map(function (d) { return d.q; })); c = c.filter(function (d) { return d.q === q; });          // real lifts before improvised ones
        sp = Math.min.apply(null, c.map(X.strain)); c = c.filter(function (d) { return X.strain(d) === sp; });                    // gentlest on the protected areas
        u = Math.min.apply(null, c.map(function (d) { return use[d.name] || 0; })); c = c.filter(function (d) { return (use[d.name] || 0) === u; });
        c = c[seed === 0 ? 0 : (seed + t + r) % c.length];
        e = { def: c, n: 2, warm: 0, drop: 0, pair: 0, i: 1000 + day.ex.length, slot: slotOf(c), orig: c.name, light: 1 };
        before = weeklyOf(plan); day.ex.push(e);
        if (grew(before, weeklyOf(plan)) || (secs(day, P) > cap && !(trim && makeRoom(day)))) { day.ex.pop(); continue; }
        here[c.name] = 1; use[c.name] = (use[c.name] || 0) + 1; got++;
      }
      if (got) added++;
    });
    return added;
  }
  // light leg touches added to a finished plan (a generated one or a ready-made program): the new plan, or the same plan when nothing could be added
  function withLegTouches(p, opts) {
    var X, days, gaps = {}, r;
    if (!p || !p.ok || !p.days) return p;
    X = ctxOf(opts);
    if (X.error) return p;
    X.D = p.days.length;
    days = rebuild(p);
    if (!touchLegs(X, days, (opts && opts.seed) | 0)) return p;
    (p.gapRoles || []).forEach(function (g) { gaps[g] = 1; });
    r = report(X, days, gaps, p.swapsAll || [], p.level);
    return p.fixed ? asFixed(r, p) : r;
  }
  function legTouchDays(p) {                                              // the weekdays that have light leg touches in this plan
    var out = [];
    ((p && p.days) || []).forEach(function (d) { if (d.exercises.some(function (e) { return e.light; })) out.push(d.weekday); });
    return out;
  }
  function planDays(p) { return p.days.map(function (d) { return { weekday: d.weekday, ex: d.exercises.map(function (e) { var def = defOf(e.name); return { def: def || { t: e.tier, m: e.wmuscle, role: e.role }, n: e.work }; }) }; }); }
  function canTouchLegs(p) {                                              // true when the plan has a hard leg day and at least one day without leg work (so the switch can matter)
    if (!p || !p.ok || !p.days) return false;
    return touchDays(planDays(p)).length > 0 || legTouchDays(p).length > 0;
  }
  function legTouchWhy(p) {                                               // why a plan has nowhere to add light leg work: 'all' (every day already has leg work), 'heavy' (no hard leg day to ease into), '' (there is somewhere)
    var days;
    if (!p || !p.ok || !p.days) return '';
    days = planDays(p);
    if (days.every(legWorkIn)) return 'all';
    if (!days.some(function (d) { return legSetsOf(d) >= 6; })) return 'heavy';
    return '';
  }

  // ------------------------------------------------------------------ what a plan adds up to (for a fresh plan, and again after the person swaps an exercise)
  // plan = [{ weekday, key, label, variant, mu, ex: [{ def, n, warm, drop, pair, i, slot, orig }] }]
  function lightFlag(e, o) { if (e.light) o.light = true; return o; }          // (only a light leg touch carries the flag, so a default plan stays exactly as it was)
  function report(X, plan, skipped, swapsAll, level) {
    var lvl = X.lvl, areaOf = X.areaOf, skipM = X.skipM, all = X.all, pool = X.pool, banned = X.banned, D = X.D, cap = X.cap, P = X.P, fixed = false;
    var w = weeklyOf(plan), wd = weeklyOf(plan, true), warnings = [], out = [], t, notes = [], excluded = {};
    function minOf(m) { return P.lo[m] != null ? P.lo[m] : P.min; }
    function maxOf(m) { return P.hi[m] != null ? P.hi[m] : P.max; }
    MU.forEach(function (m) {
      if (skipM[m]) return;
      var any = all.some(function (d) { return d.m === m; }), anyOk = pool.some(function (d) { return d.m === m; }), why, nEx, near, room;
      if (w[m] < minOf(m)) {
        nEx = pool.filter(function (d) { return d.m === m; }).length;
        near = MU.filter(function (x) { return x !== m && w[x] > maxOf(x) - 1; }).map(function (x) { return MNAME[x].toLowerCase(); });
        room = plan.some(function (d) { return allowsDay(d, m) && secs(d) < cap - 600; });
        why = !any ? 'Nothing in your equipment list works this muscle directly. A different kind of equipment would unlock it.' : (!anyOk ? 'The exercises for it were left out to protect your injured areas.' :
          (!room ? (D <= 2 ? 'With ' + D + ' day' + (D > 1 ? 's' : '') + ' a week a ' + (cap / 60) + '-minute workout cannot fit more.' : 'The ' + (cap / 60) + '-minute limit left no room for more. More days, longer workouts or the supersets option would make room.') :
            (near.length ? 'Adding more would push ' + near.join(' / ') + ' over ' + maxOf(MU.filter(function (x) { return MNAME[x].toLowerCase() === near[0]; })[0]) + ' sets.' : 'Your equipment only offers ' + nEx + ' exercise' + (nEx === 1 ? '' : 's') + ' for it.')));
        warnings.push({ muscle: m, kind: 'low', text: MNAME[m] + ': about ' + (Math.round(w[m] * 2) / 2) + ' sets a week (aim for ' + minOf(m) + '+). ' + why });
      }
      if (w[m] > maxOf(m)) warnings.push({ muscle: m, kind: 'high', text: MNAME[m] + ': about ' + (Math.round(w[m] * 2) / 2) + ' sets a week (over ' + maxOf(m) + ').' });
    });
    Object.keys(skipM).forEach(function (m) { notes.push(MNAME[m] + ' is left out, as you asked (it can still get a little help from other lifts).'); });
    Object.keys(lvl).forEach(function (c) {
      var n = all.filter(function (d) { return banned(d).indexOf(c) >= 0; }).length;
      excluded[areaOf[c].id] = n;
    });
    plan.forEach(function (day) {
      var exs = day.ex.map(function (e) {
        var types = [], x, caution = [], c, desc = describe(e.def), alt = similar(X, day, e);
        if (e.types) types = e.types.slice();
        else {
          if (e.warm) types.push('Warmup');
          for (x = 0; x < e.n; x++) types.push(e.pair ? 'Super' : (e.drop && x === e.n - 1 ? 'Drop' : (e.fail && x === e.n - 1 ? 'Failure' : 'Normal')));
        }
        for (c in lvl) if (lvl[c] === 'easy' && (e.def.str[c] || 0) >= 2) caution.push(areaOf[c].label.toLowerCase());
        if (e.target) fixed = true;
        return lightFlag(e, { name: e.def.name, muscle: APPMU[e.def.m], wmuscle: e.def.m, tier: e.def.t, target: e.target || (e.light ? lightTarget(e.def) : targetText(e.def, day.variant, P)), types: types, role: e.def.role, need: e.def.need.slice(), sup: !!e.pair, pair: e.pair, work: e.n, slot: { role: e.slot.role, m: e.slot.m, cls: e.slot.cls }, orig: e.orig, alts: Math.max(0, alt.length - 1),
          canRevert: e.orig !== e.def.name && alt.some(function (d) { return d.name === e.orig; }),
          helpers: e.def.s.slice(), main: desc.main, helps: desc.helps, stabilises: desc.stabilises, careful: caution,
          note: caution.length ? 'Go easy on your ' + caution.join(' and ') + ': start light and stay in a pain-free range.' : '' });
      });
      t = secs(day, P);
      if (t > cap) warnings.push({ muscle: '', kind: 'time', text: WD[day.weekday] + ' is estimated at ' + Math.round(t / 60) + ' minutes.' });
      out.push({ weekday: day.weekday, key: day.key, label: day.label, minutes: Math.round(t / 60), exercises: exs });
    });
    var lt = plan.filter(function (d) { return d.ex.some(function (e) { return e.light; }); });
    if (lt.length) notes.push('Light leg work on ' + lt.map(function (d) { return WD[d.weekday]; }).join(' and ') + ', so your legs get a little attention all week and leg day is not a shock. Keep those sets easy.');
    var sk = Object.keys(skipped).filter(function (r) { return !skipM[ROLE_MU[r]]; });
    if (sk.length) warnings.push({ muscle: '', kind: 'gap', text: 'No exercise found for ' + sk.map(function (r) { return ROLE_NAME[r] || r; }).join(', ') + ' (not enough equipment, or ruled out by your injuries).' });
    var inPlan = {}; plan.forEach(function (day) { day.ex.forEach(function (e) { inPlan[e.def.name] = 1; }); });
    return { ok: true, days: out, weekly: w, direct: wd, warnings: warnings, notes: notes, swaps: swapsAll.filter(function (s) { return inPlan[s.to]; }), swapsAll: swapsAll, gapRoles: Object.keys(skipped), excluded: excluded,
      split: (P.splitName && P.splitName[D]) || SPLITNAME[D], count: D, seed: X.seed, level: level && LEVELS[level] ? level : 'beginner', goal: P.key, fixed: fixed, bounds: { min: P.min, max: P.max, lo: P.lo, hi: P.hi } };
  }

  // ------------------------------------------------------------------ swapping one exercise for a similar one (the < > and shuffle buttons on the review step)
  // An exercise keeps the "slot" it was generated for: its muscle, whether it is a compound or an isolation lift, and its kind of movement. A swap stays inside the slot, so every muscle keeps
  // the same number of direct sets (only the helper-muscle credit shifts) and the < > buttons always walk the same list in the same order. Only exercises that fit the person's equipment,
  // injuries, skip list and resting muscles are ever offered, and never one that is already in the same workout.
  function slotOf(def) { return { role: def.role, m: def.m, cls: def.t === 1 ? 1 : 2 }; }
  function similar(X, day, e) {                                          // what can stand in for e on this day, closest first (e itself is in the list)
    var s = e.slot, taken = {}, order = [s.role].concat(FB[s.role] || []), list;     // the slot's own kind of lift first, then the kinds the generator itself lets stand in for it
    day.ex.forEach(function (x) { if (x !== e) taken[x.def.name] = 1; });
    function rank(d) { return order.indexOf(d.role); }
    list = X.pool.filter(function (d) { return d.m === s.m && (d.t === 1 ? 1 : 2) === s.cls && order.indexOf(d.role) >= 0 && !taken[d.name]; });
    if (list.indexOf(e.def) < 0) list.push(e.def);
    return list.sort(function (a, b) { return (rank(a) - rank(b)) || (a.q - b.q) || (X.strain(a) - X.strain(b)) || (b.t - a.t) || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0); });
  }
  function rebuild(p) {                                                  // a finished plan back into the generator's own shape
    return p.days.map(function (d) {
      return { weekday: d.weekday, key: d.key, label: d.label, variant: VARIANT[d.key] || 0, mu: DAYMU[d.key] || null,
        ex: d.exercises.map(function (e, i) {
          return { def: defOf(e.name), n: e.work, warm: e.types[0] === 'Warmup' ? 1 : 0, drop: e.types.indexOf('Drop') >= 0 ? 1 : 0, pair: e.pair || 0, i: i, slot: { role: e.slot.role, m: e.slot.m, cls: e.slot.cls }, orig: e.orig, light: e.light ? 1 : 0, target: p.fixed ? e.target : '', types: p.fixed ? e.types.slice() : null };
        }) };
    });
  }
  function locate(p, opts, di, ei) {                                     // { X, days, day, e } for exercise ei of day di, or { error }
    var X, days, day, e;
    if (!p || !p.ok || !p.days) return { error: 'There is no plan to change.' };
    X = ctxOf(opts);
    if (X.error) return { error: X.error };
    X.D = p.days.length;
    days = rebuild(p); day = days[di]; e = day && day.ex[ei];
    if (!e || !e.def) return { error: 'That exercise is not in the plan.' };
    return { X: X, days: days, day: day, e: e };
  }
  function alternatives(p, opts, di, ei) {                               // { names: [closest first], index: where the current one sits, same: how many do the very same kind of lift }
    var r = locate(p, opts, di, ei), list;
    if (r.error) return { names: [], index: -1, same: 0, error: r.error };
    list = similar(r.X, r.day, r.e);
    return { names: list.map(function (d) { return d.name; }), index: list.indexOf(r.e.def), same: list.filter(function (d) { return d.role === r.e.slot.role; }).length };
  }
  // how: 1 (next) | -1 (previous) | 'shuffle' | { to: 'Exercise name' }; rnd: optional () => [0, 1) (for tests). Returns { ok, plan, from, to } with a whole new plan (weekly sets, minutes, warnings recalculated)
  function swap(p, opts, di, ei, how, rnd) {
    var r = locate(p, opts, di, ei), X, e, list, idx, nd = null, lim, others, near, from, gaps = {};
    if (r.error) return { ok: false, error: r.error, plan: p };
    X = r.X; e = r.e; list = similar(X, r.day, e); idx = list.indexOf(e.def); from = e.def.name;
    if (how && typeof how === 'object') nd = list.filter(function (d) { return d.name === how.to; })[0] || null;
    else if (list.length >= 2) {
      if (how === 'shuffle') {
        lim = Math.max(X.strain(e.def), Math.min.apply(null, list.map(X.strain)) + 2);    // a shuffle never lands on anything harder on your protected areas than what you have (the arrows can)
        others = list.filter(function (d) { return d !== e.def; });
        near = others.filter(function (d) { return d.role === e.slot.role && X.strain(d) <= lim; });
        if (!near.length) near = others.filter(function (d) { return X.strain(d) <= lim; });
        if (!near.length) near = others;
        lim = Math.min.apply(null, near.map(function (d) { return d.q; }));              // real gym / free-weight lifts before improvised ones, as when the plan was made
        near = near.filter(function (d) { return d.q === lim; });
        nd = near[Math.floor((rnd || Math.random)() * near.length) % near.length];
      } else nd = list[(idx + (how === -1 ? -1 : 1) + list.length) % list.length];
    }
    if (!nd) return { ok: false, error: list.length < 2 ? 'Nothing else in your equipment list does the same job.' : 'That exercise is not available here.', plan: p };
    if (nd === e.def) return { ok: true, plan: p, from: from, to: from };
    e.def = nd;
    (p.gapRoles || []).forEach(function (g) { gaps[g] = 1; });
    return { ok: true, plan: p.fixed ? asFixed(report(X, r.days, gaps, p.swapsAll || [], p.level), p) : report(X, r.days, gaps, p.swapsAll || [], p.level), from: from, to: nd.name };
  }

  // ------------------------------------------------------------------ normalising a routine (every set typed, every exercise with target reps)
  var TYPES = ['Warmup', 'Normal', 'Failure', 'Drop', 'Super'];
  function cleanTarget(t) {                                              // '8-12', '8 - 12 reps', '10', '30-60 sec', '30 min' -> '8-12 Reps' | '' when it is not a target
    var m = /^\s*(\d{1,3})\s*(?:[-–]\s*(\d{1,3}))?\s*(reps?|sec(?:onds?)?|s|min(?:ute)?s?)?\s*$/i.exec(String(t == null ? '' : t));
    if (!m) return '';
    var a = +m[1], b = m[2] ? +m[2] : 0, unit = !m[3] ? ' Reps' : /^min/i.test(m[3]) ? ' Min' : /^s/i.test(m[3]) ? ' Sec' : ' Reps';
    if (a < 1 || (b && b < a)) return '';
    return (b ? a + '-' + b : String(a)) + unit;
  }
  function guessTarget(ex) {                                             // the library's target when the exercise is known, else a sensible default for its muscle
    var d = byName(ex && ex.name), m = ex && ex.muscle;
    if (d) return targetText(d, 0);
    if (m === 'CARDIO' || (ex && ex.cardio)) return '30 Min';
    if (m === 'CORE') return '10-15 Reps';
    if (m === 'CALVES') return '10-20 Reps';
    if (m === 'BICEPS' || m === 'TRICEPS') return '10-15 Reps';
    return '8-12 Reps';
  }
  function normalize(routine) {                                          // fills in whatever is missing; returns how many exercises / sets it had to fix
    var fixed = { target: 0, sets: 0, types: 0 };
    if (!routine || !routine.days) return fixed;
    Object.keys(routine.days).forEach(function (dk) {
      (routine.days[dk] || []).forEach(function (ex) {
        var c = cleanTarget(ex.target), i;
        if (!c) { ex.target = guessTarget(ex); fixed.target++; } else if (c !== ex.target) ex.target = c;
        if (!ex.sets || !ex.sets.length) { ex.sets = [{ type: 'Normal', weight: '', reps: '' }, { type: 'Normal', weight: '', reps: '' }, { type: 'Normal', weight: '', reps: '' }]; fixed.sets++; }
        for (i = 0; i < ex.sets.length; i++) if (TYPES.indexOf(ex.sets[i].type) < 0) { ex.sets[i].type = 'Normal'; fixed.types++; }
      });
    });
    return fixed;
  }

  // ------------------------------------------------------------------ a fixed plan (a ready-made program) in the generator's own report shape
  // spec = { split: 'name', days: [{ weekday, label, key, ex: [{ name, n: working sets, target: '4-6 Reps', warm: 1, types: ['Normal', ...] }] }] }; every name must be in the library (prog: entries included).
  // opts: { level, maxMin, profile } - no equipment or injury filtering (a program is the program); the swap buttons still offer similar lifts from the person's own equipment when opts.equip is given.
  function fromSpec(spec, o) {
    o = o || {};
    var X = ctxOf({ days: spec.days.map(function (d) { return d.weekday; }), equip: o.equip && o.equip.length ? o.equip : allTokens(), seed: 0, maxMin: o.maxMin || 120, level: o.level, injuries: o.injuries, profile: o.profile }), missing = [], plan, r;
    if (X.error) return { ok: false, error: X.error };
    plan = spec.days.map(function (d) {
      return { weekday: d.weekday, key: d.key || 'prog', label: d.label, variant: 0, mu: null, ex: d.ex.map(function (e, i) {
        var def = defOf(e.name);
        if (!def) { missing.push(e.name); return null; }
        return { def: def, n: e.n, warm: e.warm ? 1 : 0, drop: 0, pair: 0, i: i, slot: slotOf(def), orig: def.name, target: e.target || '', types: e.types || null, fail: e.fail || 0 };
      }).filter(Boolean) };
    });
    if (missing.length) return { ok: false, error: 'Not in the exercise library: ' + missing.join(', ') };
    X.D = plan.length;
    return asFixed(report(X, plan, {}, [], o.level), { split: spec.split });
  }
  // a ready-made program is the program: the per-muscle "aim for 10+" warnings (written for generated plans) become a plain list the screen can show as information;
  // from = the plan (or { split }) this one replaces, so a swap keeps the program's name and bookkeeping
  function asFixed(r, from) {
    r.split = (from && from.split) || r.split; r.fixed = true;
    ['program', 'phase', 'deload', 'rungs', 'wanted'].forEach(function (k) { if (from && from[k] !== undefined) r[k] = from[k]; });
    r.volume = r.warnings.filter(function (w) { return w.kind === 'low' || w.kind === 'high'; }).map(function (w) { return { muscle: w.muscle, kind: w.kind, sets: Math.round(r.weekly[w.muscle] * 2) / 2 }; });
    r.warnings = r.warnings.filter(function (w) { return w.kind !== 'low' && w.kind !== 'high'; });
    return r;
  }

  root.SICLIB = {
    MU: MU, MNAME: MNAME, APPMU: APPMU, WD: WD, EQ: EQ, MACHINES: MACHINES, LIB: LIB, RECIPES: RECIPES, SPLITS: SPLITS, SPLITNAME: SPLITNAME, PRESET: PRESET, TYPES: TYPES, AREAS: AREAS, LEVELS: LEVELS, TIMES: TIMES,
    MIN: MIN, MAX: MAX, addProgRows: function (rows) { rows.forEach(function (r) { if (!BYNAME[r[0].toLowerCase()]) addProg(mkDef(r)); }); }, allTokens: allTokens, fullGym: fullGym, sortDays: sortDays, gaps: gaps, evenness: evenness, generate: generate, withLegTouches: withLegTouches, legTouchWhy: legTouchWhy, legTouchDays: legTouchDays, canTouchLegs: canTouchLegs, cleanTarget: cleanTarget, normalize: normalize, guessTarget: guessTarget,
    byName: byName, describe: describe, targetText: targetText, secs: secs, weeklyOf: weeklyOf, alternatives: alternatives, swap: swap, fromSpec: fromSpec, restOf: restOf, workOf: workOf, profOf: profOf,
    bannedBy: function (o) { o = o || {}; var X = ctxOf({ days: [1], equip: allTokens(), injuries: o.injuries, avoidMuscles: o.avoidMuscles, skip: o.skip }); return X.banned || function () { return []; }; }      // (def) -> the area codes / 'muscle' / 'skip' that rule an exercise out for these injuries
  };
})(typeof window !== 'undefined' ? window : globalThis);
