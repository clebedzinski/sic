/* ============================================================================================
   SIC exercise catalog (v0.8.0) - guide entries for the exercises the app's own library already has (198 names, including the program spellings).
   A(family, implement, name, 'variations', { aka: [...], pos, tip, err: [[title, why, fix]], cues, easier: [...], harder: [...], ov, motion, mp })
   The muscles, equipment and reps of these come from the library itself (web/sic-lib.js); more exercises are in web/sic-catalog-*.js.
   ============================================================================================ */
(function (root) {
  'use strict';
  var C = root.SICCAT, A = C.A, R = C.guessRule;

  // ================================================================== LOWER BODY
  // ---- squats
  A('squat', 'bb', 'Barbell Back Squat', '', { aka: ['Back Squat', 'Squat', 'Barbell Squat'], easier: ['Dumbbell Goblet Squat', 'Leg Press'], harder: ['Front Squat'] });
  A('legpress', 'mch', 'Leg Press', '', { aka: ['Seated Leg Press', 'Seated Leg Press (Machine)', 'Leg Press Machine', 'Hip Sled', 'Hip Sled (Machine)', 'Machine Incline Leg Press'], easier: ['Bodyweight Squat'], harder: ['Barbell Back Squat'],
    pos: 'Sit with your back and hips flat on the pad, and put your feet about shoulder-width apart in the middle of the platform. A higher foot position shifts more work to your butt and hamstrings; a lower one shifts it to your quads.' });
  A('legpress', 'mch', 'Hack Squat', 'hack', { aka: ['Hack Squat Machine', 'Machine Squat'], easier: ['Leg Press'], harder: ['Barbell Back Squat'] });
  A('squat', 'smith', 'Smith Machine Squat', '', {});
  A('squat', 'bb', 'Front Squat', 'front', { aka: ['Barbell Front Squat'], easier: ['Dumbbell Goblet Squat'] });
  A('squat', 'db', 'Dumbbell Goblet Squat', 'goblet', { aka: ['Goblet Squat', 'Prying Goblet Squat'], harder: ['Front Squat', 'Barbell Back Squat'] });
  A('squat', 'kb', 'Kettlebell Goblet Squat', 'goblet', { aka: ['Kettlebell Squat'] });
  A('squat', 'vest', 'Weighted-Vest Squat', 'weighted', { aka: ['Weighted Vest Squat'] });
  A('squat', 'bw', 'Bodyweight Squat', '', { aka: ['Air Squat', 'Body Weight Squat', 'Full Squat', 'Squats'], harder: ['Dumbbell Goblet Squat'] });
  A('squat', 'band', 'Banded Squat', '', { aka: ['Band Squat', 'Resistance Band Squat'] });
  A('squat', 'db', 'Dumbbell Front Squat', 'front', {});

  // ---- single-leg work
  A('lunge', 'db', 'Dumbbell Walking Lunge', 'walk', { aka: ['Walking Lunge', 'Dumbbell Lunge (Walking or In-Place)', 'Walking Lunges'] });
  A('lunge', 'db', 'Bulgarian Split Squat', 'bulgarian', { aka: ['Dumbbell Bulgarian Split Squat', 'Rear-Foot-Elevated Split Squat'] });
  A('stepup', 'db', 'Dumbbell Step-up', '', { aka: ['Dumbbell Step Up', 'Step-up', 'Step Up'] });
  A('lunge', 'db', 'Dumbbell Split Squat', 'split', { aka: ['Split Squat', 'Single Leg Split Squat (Dumbbell)'] });
  A('lunge', 'bb', 'Barbell Reverse Lunge', 'reverse', { aka: ['Reverse Lunge (barbell)'] });
  A('lunge', 'kb', 'Kettlebell Lunge', '', {});
  A('lunge', 'vest', 'Weighted-Vest Reverse Lunge', 'reverse weighted', {});
  A('lunge', 'bw', 'Reverse Lunge (bodyweight)', 'reverse', { aka: ['Reverse Lunge', 'Reverse lunge'] });
  A('lunge', 'bw', 'Bulgarian Split Squat (bodyweight)', 'bulgarian', {});
  A('lunge', 'db', 'Dumbbell Lunge (In-Place)', '', { aka: ['Dumbbell Lunge'] });
  A('lunge', 'bb', 'Barbell Lunge', '', {});

  // ---- hip hinge
  A('hinge', 'bb', 'Romanian Deadlift', '', { aka: ['Romanian Deadlift (RDL)', 'RDL', 'Barbell Romanian Deadlift'], easier: ['Dumbbell Romanian Deadlift'] });
  A('hinge', 'db', 'Dumbbell Romanian Deadlift', '', { aka: ['Dumbbell RDL'] });
  A('hinge', 'kb', 'Kettlebell Romanian Deadlift', '', {});
  A('hinge', 'band', 'Banded Romanian Deadlift', '', {});
  A('hinge', 'bw', 'Single-Leg Romanian Deadlift (bodyweight)', 'sleg', { aka: ['Single-Leg Romanian Deadlift', 'Single Leg RDL', 'Single-Leg Deadlift With Body Weight'] });
  A('deadlift', 'bb', 'Barbell Deadlift', '', { aka: ['Deadlift', 'Conventional Deadlift'] });
  A('deadlift', 'db', 'Dumbbell Deadlift', '', {});
  A('deadlift', 'kb', 'Kettlebell Deadlift', '', {});

  // ---- hip extension and glutes
  A('hipthrust', 'bb', 'Barbell Hip Thrust', '', { aka: ['Hip Thrust', 'Hip thrust'] });
  A('hipthrust', 'mch', 'Glute Drive Machine', '', {});
  A('hipthrust', 'db', 'Dumbbell Hip Thrust', '', {});
  A('swing', 'kb', 'Kettlebell Swing', '', { aka: ['Two-Arm Kettlebell Swing', 'Two-Hand Kettlebell Swing', 'Kettlebell Two-Hand Swing', 'Russian Kettlebell Swing', 'Single Kettlebell Two-Hand Swing, Inside Legs'] });
  A('pullthru', 'cable', 'Cable Pull-Through', '', {});
  A('bridge', 'vest', 'Weighted-Vest Glute Bridge', 'weighted', {});
  A('bridge', 'bw', 'Glute Bridge', '', { aka: ['Bridge', 'Hip Bridge'] });
  A('glutekick', 'cable', 'Cable Glute Kickback', '', {});
  A('hipabd', 'mch', 'Hip Abduction Machine', '', { aka: ['Machine Hip Abductor', 'Hip Abductor Machine'] });
  A('glutekick', 'mch', 'Glute Kickback Machine', '', {});
  A('glutekick', 'band', 'Banded Glute Kickback', '', {});
  A('glutekick', 'ankle', 'Ankle-Weight Glute Kickback', '', {});
  A('glutekick', 'bw', 'Donkey Kick', 'donkey', { aka: ['Donkey Kicks', 'Quadruped Hip Extension'] });

  // ---- hamstring / quad / calf isolation
  A('legcurl', 'mch', 'Leg Curl Machine', '', { aka: ['Leg Curl', 'Lying Leg Curl', 'Seated Leg Curl', 'Seated Leg (Knee) Curl (Machine)', 'Kneeling Leg Curl', 'Machine Leg Curl'] });
  A('legcurl', 'ankle', 'Ankle-Weight Standing Leg Curl', 'standing', {});
  A('slidecurl', 'bw', 'Towel Hamstring Curl', '', { aka: ['Sliding Leg Curl', 'Hamstring Slide'] });
  A('legcurl', 'band', 'Banded Leg Curl', '', {});
  A('legext', 'mch', 'Leg Extension Machine', '', { aka: ['Leg Extension', 'Leg (Knee) Extension (Machine)', 'Machine Leg Extension'] });
  A('legext', 'ankle', 'Ankle-Weight Leg Extension', '', {});
  A('wallsit', 'bw', 'Wall Sit', '', { aka: ['Wall Squat Isohold', 'Wall squat isohold'] });
  A('calf', 'mch', 'Standing Calf Raise Machine', 'standing', { aka: ['Standing Calf Raise', 'Standing Calf (Heel) Raise (Machine)', 'Machine Standing Heel Raise', 'Calf Raises'] });
  A('calf', 'mch', 'Leg Press Calf Raise', 'legpress', {});
  A('calf', 'smith', 'Smith Machine Calf Raise', 'standing', { aka: ['Smith Machine Raise'] });
  A('calf', 'mch', 'Seated Calf Raise Machine', 'seated', { aka: ['Seated Calf Raise', 'Seated Calf (Heel) Raise (Machine)', 'Machine Seated Heel Raise'] });
  A('calf', 'db', 'Dumbbell Standing Calf Raise', 'standing', {});
  A('calf', 'db', 'Dumbbell Seated Calf Raise', 'seated', {});
  A('calf', 'vest', 'Weighted-Vest Calf Raise', 'standing weighted', {});
  A('calf', 'bw', 'Single-Leg Calf Raise', 'standing one', { aka: ['Single-leg calf raise', 'One-Leg Calf Raise'] });
  A('calf', 'kb', 'Kettlebell Calf Raise', 'standing', {});
  A('calf', 'band', 'Banded Calf Raise', 'standing', {});
  A('calf', 'bb', 'Barbell Standing Calf Raise', 'standing', {});

  // ================================================================== PUSH
  A('hpress', 'bb', 'Barbell Bench Press', '', { aka: ['Bench Press', 'Flat Bench Press', 'Barbell Flat Bench Press'], easier: ['Dumbbell Bench Press', 'Machine Chest Press'] });
  A('hpress', 'db', 'Dumbbell Bench Press', '', { aka: ['Flat Dumbbell Press', 'Dumbbell Press'] });
  A('hpress', 'smith', 'Smith Machine Bench Press', '', {});
  A('hpress', 'mch', 'Machine Chest Press', '', { aka: ['Chest Press Machine', 'Seated Chest Press', 'Vertical Chest Press (Machine)'] });
  A('hpress', 'db', 'Dumbbell Floor Press', 'floor', {});
  A('hpress', 'kb', 'Kettlebell Floor Press', 'floor', { aka: ['Single Kettlebell Floor Press'] });
  A('pushup', 'vest', 'Weighted-Vest Push-up', 'weighted', {});
  A('pushup', 'bw', 'Push-up', '', { aka: ['Push-ups', 'Push Ups', 'Pushup', 'Pushups', 'Press-up'], harder: ['Feet-Elevated Push-up', 'Diamond Push-up'] });
  A('hpress', 'band', 'Band Chest Press', '', {});
  A('hpress', 'bb', 'Incline Barbell Bench Press', 'incline', { aka: ['Incline Bench Press', 'Incline Barbell Press', 'Barbell Incline Press'] });
  A('hpress', 'db', 'Incline Dumbbell Bench Press', 'incline', { aka: ['Incline Dumbbell Press', 'Dumbbell Incline Press'] });
  A('dip', 'bw', 'Chest Dips', 'chest', { aka: ['Dips', 'Dip', 'Chest Dip', 'Dips (Chest)'] });
  A('pushup', 'bw', 'Feet-Elevated Push-up', 'feetup', { aka: ['Decline Push-up', 'Elevated push-up'] });
  A('fly', 'cable', 'Cable Crossover', 'crossover', { aka: ['Cable Crossover (Machine)', 'Cable Fly'] });
  A('fly', 'cable', 'Low-to-High Cable Fly', 'lowhigh', { aka: ['Cable Low-Pulley Fly'] });
  A('fly', 'mch', 'Pec Deck Fly', '', { aka: ['Pec Deck', 'Pec Deck (Machine)', 'Machine Fly', 'Pec Fly Machine'] });
  A('fly', 'db', 'Dumbbell Fly', '', { aka: ['Dumbbell Flyes', 'Dumbbell Flies', 'Flat Dumbbell Fly'] });
  A('fly', 'db', 'Dumbbell Floor Fly', 'floor', {});
  A('fly', 'band', 'Band Chest Fly', '', {});

  A('vpress', 'bb', 'Standing Barbell Overhead Press', '', { aka: ['Overhead Press', 'Standing Overhead Press', 'Barbell Shoulder Press', 'Military Press', 'Barbell Overhead Press'] });
  A('vpress', 'bb', 'Seated Barbell Overhead Press', 'seated', { aka: ['Seated Barbell Shoulder Press'] });
  A('vpress', 'bb', 'Seated Barbell Military Press', 'seated', {});
  A('vpress', 'db', 'Dumbbell Shoulder Press', '', { aka: ['Seated Dumbbell Shoulder Press', 'Dumbbell Overhead Press', 'Standing Dumbbell Press'] });
  A('vpress', 'db', 'Seated Dumbbell Press', 'seated', {});
  A('vpress', 'smith', 'Smith Machine Shoulder Press', '', {});
  A('vpress', 'mch', 'Machine Shoulder Press', '', { aka: ['Shoulder Press Machine'] });
  A('vpress', 'kb', 'Kettlebell Press', '', { aka: ['Single Kettlebell Press', 'One-Arm Kettlebell Press'] });
  A('vpress', 'db', 'Arnold Press', 'arnold', { aka: ['Arnold Dumbbell Press'] });
  A('hspu', 'bw', 'Pike Push-up', 'pike', { aka: ['Pike Push Ups', 'Pike Pushup'] });
  A('vpress', 'band', 'Band Overhead Press', '', {});
  A('latraise', 'db', 'Dumbbell Lateral Raise', '', { aka: ['Lateral Raise', 'Lateral Raises', 'Side Lateral Raise', 'Dumbbell Side Lateral Raise', 'Lateral Shoulder Raise', 'Dumbbell Seated Lateral Raise', 'Side Raise'] });
  A('latraise', 'cable', 'Cable Lateral Raise', '', {});
  A('latraise', 'band', 'Band Lateral Raise', '', {});
  A('latraise', 'wrist', 'Wrist-Weight Lateral Raise', '', {});
  A('upright', 'bb', 'Barbell Upright Row', '', { aka: ['Upright Row'] });

  A('rearfly', 'mch', 'Reverse Pec Deck', '', { aka: ['Machine Reverse Fly', 'Machine Rear Deltoid Fly', 'Rear Delt Machine', 'Reverse Fly Machine'] });
  A('facepull', 'cable', 'Cable Face Pull', '', { aka: ['Face Pull', 'Face Pulls', 'Face Pull (Machine)'] });
  A('rearfly', 'db', 'Bent-Over Dumbbell Rear Delt Fly', 'bent', { aka: ['Rear Delt Fly', 'Dumbbell Rear Delt Fly', 'Rear Delt Lateral Raise', 'Bent-Over Lateral Raise', 'Dumbbell Bent-Over Raise'] });
  A('rearfly', 'db', 'Dumbbell Rear Delt Row', 'row', {});
  A('rearfly', 'bb', 'Barbell Rear Delt Row', 'row', {});
  A('rearfly', 'db', 'Dumbbell Rear Lateral Raise', 'bent', {});
  A('rearfly', 'db', 'Bent-Over Rear Delt Raise', 'bent', {});
  A('rearfly', 'band', 'Band Pull-Apart', 'pullapart', { aka: ['Band Pull Apart', 'Banded Pull-Apart', 'Pull-Apart'] });
  A('facepull', 'band', 'Band Face Pull', '', {});
  A('rearfly', 'bw', 'Prone Y Raise', 'prone', { aka: ['Y Raise', 'Prone Y-Raise'] });

  // ---- arms
  A('curl', 'bb', 'Barbell Curl', '', { aka: ['Barbell Bicep Curl', 'Barbell Biceps Curl', 'Barbell Biceps Curl (ETM)', 'Standing Barbell Curl'] });
  A('curl', 'bb', 'E-Z Bar Curl', 'ez', { aka: ['EZ Bar Curl', 'EZ-Bar Curl'] });
  A('curl', 'db', 'Dumbbell Curl', '', { aka: ['Curls', 'Curl', 'Dumbbell Bicep Curl', 'Dumbbell Biceps Curl', 'Standing Dumbbell Curl', 'Bicep Curl', 'Biceps Curl', 'Alternating Standing Biceps Curl With Dumbbells'] });
  A('curl', 'db', 'Alternating Dumbbell Curl', 'alt', {});
  A('curl', 'db', 'Hammer Curl', 'neutral', { aka: ['Hammer Curls', 'Alternating Standing Hammer Curl With Dumbbells'] });
  A('curl', 'db', 'Dumbbell Hammer Curl', 'neutral', {});
  A('curl', 'cable', 'Cable Curl', '', { aka: ['Cable Biceps Curl', 'High-Pulley Curl'] });
  A('curl', 'mch', 'Biceps Curl Machine', '', { aka: ['Machine Biceps Curl', 'Machine Curl', 'Preacher Curl Machine', 'Machine Flat-Pad Curl'] });
  A('curl', 'db', 'Incline Dumbbell Curl', 'incline', { aka: ['Incline Curl'] });
  A('curl', 'db', 'Preacher Curl', 'preacher', { aka: ['Preacher Bench Curl'] });
  A('curl', 'db', 'Dumbbell Preacher Curl', 'preacher', {});
  A('curl', 'bb', 'EZ-Bar Preacher Curl', 'preacher ez', {});
  A('curl', 'kb', 'Kettlebell Curl', '', {});
  A('curl', 'band', 'Band Curl', '', { aka: ['Banded Curl', 'Resistance Band Curl'] });
  A('curl', 'wrist', 'Wrist-Weight Curl', '', {});

  A('pushdown', 'cable', 'Triceps Pushdown', '', { aka: ['Tricep Pushdown', 'Cable Pushdown', 'Triceps Pushdown (Machine)', 'Push-Down'] });
  A('pushdown', 'cable', 'Cable Rope Pushdown', 'rope', { aka: ['Rope Pushdown', 'Rope Push-Down', 'Rope Attachment', 'Rope Triceps Pushdown'] });
  A('triext', 'cable', 'Overhead Cable Extension', 'overhead', { aka: ['Overhead Cable Triceps Extension', 'Cable Overhead Triceps Extension'] });
  A('triext', 'mch', 'Machine Triceps Extension', 'machine', { aka: ['Triceps Extension Machine'] });
  A('triext', 'db', 'Overhead Dumbbell Extension', 'overhead', { aka: ['Dumbbell Overhead Triceps Extension', 'Overhead Triceps Extension'] });
  A('triext', 'bb', 'Skull Crusher', 'lying', { aka: ['Skull Crushers', 'Skullcrusher', 'Lying Triceps Extension', 'Lying Triceps Extension ("Skullcrusher")', 'Barbell Lying Triceps Extension'] });
  A('triext', 'db', 'Dumbbell Skull Crusher', 'lying', { aka: ['Dumbbell Lying Triceps Extension'] });
  A('kickback', 'db', 'Dumbbell Kickback', '', { aka: ['Dumbbell Kickbacks', 'Triceps Kickback', 'Tricep Kickback'] });
  A('triext', 'kb', 'Kettlebell Overhead Extension', 'overhead', {});
  A('pushdown', 'band', 'Band Pushdown', '', {});
  A('triext', 'db', 'Seated Triceps Press', 'seated overhead', {});
  A('hpress', 'bb', 'Close-Grip Bench Press', 'close', { aka: ['Close Grip Bench Press', 'Narrow-Grip Bench Press'] });
  A('hpress', 'db', 'Close-Grip Dumbbell Bench Press', 'close', {});
  A('dip', 'bw', 'Triceps Dips', 'triceps', { aka: ['Tricep Dips', 'Triceps Dip', 'Parallel Bar Dip'] });
  A('pushup', 'bw', 'Diamond Push-up', 'diamond', { aka: ['Diamond Push Ups', 'Diamond Pushup'] });
  A('dip', 'bw', 'Bench Dip', 'bench', { aka: ['Bench Dips', 'Bench dip'] });

  // ================================================================== PULL
  A('row', 'bb', 'Barbell Row', '', { aka: ['Bent Over Row', 'Bent-Over Row', 'Bent-Over Row With Barbell', 'Barbell Bent-Over Row', 'Bent Over Barbell Row'] });
  A('row', 'bb', 'Pendlay Row', 'pendlay', {});
  A('row', 'db', 'Chest-Supported Dumbbell Row', 'supported', { aka: ['Chest Supported Row', 'Incline Dumbbell Row'] });
  A('row', 'db', 'One-Arm Dumbbell Row', 'one', { aka: ['Single-Arm Dumbbell Row', 'Dumbbell Row', 'One Arm Dumbbell Row'] });
  A('row', 'db', 'Two-Arm Dumbbell Row', '', {});
  A('row', 'cable', 'Seated Cable Row', 'seated', { aka: ['Cable Row', 'Low-Pulley Seated Row', 'Low-Pulley Seated Row (Machine)'] });
  A('row', 'cable', 'Seated Cable Row (Close-Grip)', 'seated close', {});
  A('row', 'cable', 'Seated Cable Row (Wide-Grip)', 'seated wide', {});
  A('row', 'mch', 'Seated Row Machine', 'seated', { aka: ['Machine Row', 'Row Machine'] });
  A('row', 'kb', 'Kettlebell Row', '', { aka: ['Standing Single Kettlebell Row', 'Single Kettlebell Row'] });
  A('row', 'band', 'Band Row', '', { aka: ['Banded Row', 'Resistance Band Row'] });
  A('invrow', 'bw', 'Inverted Row (sturdy table or low bar)', '', { aka: ['Inverted Row', 'Inverted row', 'Australian Pull-up', 'Body Row', 'Bodyweight Row'] });

  A('pullup', 'vest', 'Weighted Pull-up', 'weighted', {});
  A('pullup', 'bw', 'Pull-up', '', { aka: ['Pull-ups', 'Pull Ups', 'Pullups', 'Pull-Up', 'Pullup'] });
  A('pullup', 'bw', 'Chin-up', 'chin', { aka: ['Chin-ups', 'Chin Ups', 'Chinups', 'Chin-Up', 'Reverse-Grip Pull-Up', 'Reverse-grip pull-up', 'Reverse Grip Pull-Up'] });
  A('pulldown', 'mch', 'Lat Pulldown', '', { aka: ['Lat Pull-Down', 'Lat Pull Down', 'Lat Pulldown (Machine)', 'Machine Lat Pull-Down', 'Lat Pulldown (Medium-Grip)', 'Lat Pulldown (Cable)'] });
  A('pulldown', 'mch', 'Close-Grip Lat Pulldown', 'close', { aka: ['Lat Pulldown (Close-Grip)', 'Close-Grip Pull-Down'] });
  A('pulldown', 'cable', 'Cable Lat Pulldown', '', {});
  A('pulldown', 'cable', 'Neutral-Grip Cable Pulldown', 'neutral', { aka: ['Neutral-Grip Pulldown', 'Handlebar Pull-Down', 'Handlebar Variation', 'Handlebar variation'] });
  A('pullup', 'mch', 'Assisted Pull-up', 'assisted', { aka: ['Assisted Pull Up', 'Machine-Assisted Pull-up', 'Assisted Chin-up'] });
  A('pulldown', 'band', 'Band Pulldown', '', { aka: ['Banded Pulldown'] });
  A('pullover', 'cable', 'Straight-Arm Pulldown', 'straightarm', { aka: ['Straight Arm Pulldown', 'Straight-Arm Lat Pulldown'] });
  A('pullover', 'db', 'Dumbbell Pullover', '', { aka: ['Dumbbell Pull-over', 'Pullover'] });
  A('backext', 'mch', 'Back Extension', '', { aka: ['Back Extensions', 'Lumbar Extension', 'Machine Lumbar Extension', 'Hyperextension', '45-Degree Back Extension', 'Roman Chair Back Extension', 'Incline Lumbar Extension'] });
  A('shrug', 'bb', 'Barbell Shrug', '', { aka: ['Barbell Shrugs', 'Shrug', 'Shrugs'] });
  A('shrug', 'db', 'Dumbbell Shrug', '', { aka: ['Dumbbell Shrugs'] });
  A('backext', 'bw', 'Superman', 'superman', { aka: ['Supermans', 'Superman Back Extension'] });
  A('rearfly', 'bw', 'Reverse Snow Angel', 'snowangel', { aka: ['Prone Snow Angel', 'Reverse Snow Angels'] });

  // ================================================================== CORE
  A('crunch', 'cable', 'Cable Crunch', '', { aka: ['Kneeling Cable Crunch', 'Rope Crunch', 'Machine Rope Crunch', 'Cable Rope Crunch'] });
  A('legraise', 'bw', 'Hanging Leg Raise', 'hanging', { aka: ['Hanging Leg Raises', 'Straight-leg hanging leg raise'] });
  A('legraise', 'bw', 'Hanging Knee Raise', 'hangingknee', { aka: ['Hanging Knee Raises', 'Hanging leg raise with bent knees', 'Knee-Up', 'Knee Raise'] });
  A('crunch', 'mch', 'Ab Crunch Machine', '', { aka: ['Abdominal Crunch (Machine)', 'Machine Crunch', 'Machine Crunch With Chest Pad', 'Ab Machine'] });
  A('plank', 'bw', 'Plank', '', { aka: ['Forearm Plank', 'Front Plank', 'Front plank', 'Planks', 'Elbow Plank'] });
  A('plank', 'vest', 'Weighted-Vest Plank', 'weighted', {});
  A('plank', 'bw', 'Side Plank', 'side', { aka: ['Side Planks'] });
  A('legraise', 'bw', 'Reverse Crunch', 'reverse', { aka: ['Reverse Crunches'] });
  A('crawl', 'bw', 'Dead Bug', 'deadbug', { aka: ['Dead Bugs', 'Deadbug'] });
  A('crawl', 'bw', 'Bird Dog', 'birddog', { aka: ['Bird-Dog', 'Bird Dogs', 'Quadruped Arm and Leg Raise'] });
  A('crunch', 'bw', 'Bicycle Crunch', 'bicycle', { aka: ['Bicycle', 'Air Bicycles', 'Bicycle Crunches', 'Bicycles'] });
  A('antirot', 'band', 'Pallof Press', '', { aka: ['Pallof press', 'Band Pallof Press', 'Cable Pallof Press'] });
  A('twist', 'cable', 'Cable Woodchop', 'chop', { aka: ['Woodchop', 'Cable Wood Chop', 'Wood Chop', 'Cable Chop'] });
  A('twist', 'db', 'Dumbbell Russian Twist', 'seated', { aka: ['Russian Twist', 'Russian Twists', 'Weighted Russian Twist'] });
  A('kbmob', 'kb', 'Kettlebell Halo', '', { aka: ['Kettlebell Halos', 'Half Kneeling Kettlebell Halo', 'Tall Kneeling Kettlebell Halo'] });
  A('rollout', 'bb', 'Barbell Rollout', '', { aka: ['Ab Wheel Rollout', 'Ab Roll-out', 'Ab Rollout', 'Barbell Roll-out'] });
  A('legraise', 'bw', "Captain's Chair Leg Raise", 'captain', { aka: ["Captain's Chair Leg Raises", 'Captains Chair Leg Raise', 'Vertical Leg Raise', 'Vertical leg raise', 'Vertical Knee Raise'] });

  // ---- names we have no entry for: guess the movement from the words (the window then says it is a general guide)
  R(/^(?!.*\b(leg|wrist|hamstring|nordic|reverse wrist)\b).*\bcurl\b/, 'curl');
  R(/\bsquat\b/, 'squat');
  R(/\bleg press\b/, 'legpress', 'none');
  R(/\b(bench press|chest press|floor press)\b/, 'hpress');
  R(/\bplank\b/, 'plank');
})(typeof window !== 'undefined' ? window : globalThis);
