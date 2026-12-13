/* ============================================================================================
   SIC exercise guides - PULL families (v0.8.0): rows, inverted row, pulldown, pull-up, pullover, shrug, upright row, back extension.
   Own-words instruction.
   ============================================================================================ */
(function (root) {
  'use strict';
  var G = root.SICGUIDE;

  G.family('row', {
    label: 'Row', kind: 'Compound: you pull toward your body', motion: 'row',
    idea: 'A row pulls a weight toward your belly with your elbows going back, while your back stays flat. It trains the big muscles of your back (lats, the muscles between your shoulder blades and the back of your shoulders) and the front of your upper arms.',
    feel: 'You should feel it in the middle and sides of your back, with your arms helping. If your lower back or your neck feels it more, lower the weight and stay flat.',
    steps: [
      'Set up for your version: hinge forward with a flat back (bent-over rows), brace against a bench or a pad, or sit tall at the machine. Hold {w} {grip} with your arms straight.',
      'Pull your shoulders back and down, tighten your stomach and keep your neck in line with your spine.',
      'Pull {w} toward your lower ribs or belly, moving your elbows back and close to your sides. Your upper back does the pulling and your arms follow.',
      'Squeeze your shoulder blades together at the end for a second. Do not shrug your shoulders toward your ears.',
      'Let your arms straighten slowly until you feel a stretch in your upper back, then pull again.'
    ],
    breathe: 'Breathe in as your arms straighten and breathe out as you pull.',
    load: 'Start with a light weight and learn to pull with the back, not the arms. A good weight lets you do smooth reps without jerking or rocking.',
    i: {
      set: ['A flat back, a long neck, the shoulders down; a hinge of about 45 degrees for bent-over versions (steeper for a pendlay row, upright for seated ones).', 'Arms straight at the start so that your lats are stretched.'],
      steps: [
        'Start the pull by moving the shoulder blades back, then bend the elbows.',
        'Pull toward the lower ribs or belly with the elbows close to your sides (about 45 degrees) for lats; a wider elbow angle shifts the work to the upper back.',
        'Squeeze and pause for a moment, then lower slowly to a full stretch.',
        'Keep your torso still: do not use your hips or legs to heave the weight.'
      ],
      cues: ['Elbows to the hips', 'Chest proud', 'Squeeze the shoulder blades', 'No jerking', 'Flat back']
    },
    a: {
      pos: 'The torso angle sets the emphasis. A more upright torso and elbows close to the sides bias the lats; a more horizontal torso and elbows flared wide bias the upper back and rear delts. Hold the spine neutral and the neck in line with the spine.',
      path: 'The pull ends with the elbow slightly behind the torso and the shoulder blade retracted; the weight travels in a line toward the lower ribs for a lat emphasis or toward the upper belly and chest for an upper back emphasis. Lower to a full stretch with the shoulder blade protracted.',
      brace: 'Brace as for a hinge: inhale, tighten the trunk and hold the position, exhale as you pull. On an unsupported row, treat a tiny change in torso angle as a sign that the weight is too high.',
      tempo: 'A 1 to 2 second pull, a 1 second squeeze and a 2 to 3 second lowering. Support (chest pad, bench) lets you do more strict reps.',
      notes: [
        'A bit of body English is acceptable on the last reps of a set, but not on the first ones.',
        'Straps remove the grip limit and let the back work longer; train the grip separately.',
        'Different grips shift the emphasis: an underhand grip includes more biceps and low lats, an overhand grip more upper back.'
      ],
      prog: 'Add load in small steps. Keep the torso angle and the range the same from week to week, and use support when the hinge starts to fail before the back does.'
    },
    mist: [
      ['Rounding the back', 'The spine bends under load and the lower back takes the strain.', 'Keep a flat back, tighten your stomach and lower the weight.'],
      ['Jerking the weight with the hips', 'Momentum takes the work from the back.', 'Keep your torso still; a lighter weight and a slower pull help.'],
      ['Shrugging the shoulders to the ears', 'The upper traps do the work instead of the lats and the mid-back.', 'Pull the shoulders down and back before you pull with the arms.'],
      ['Pulling with the arms only', 'The biceps tire before the back does.', 'Start the pull with the shoulder blades and think of the hands as hooks.'],
      ['Cutting the stretch short', 'You lose the range where the back works hardest.', 'Let the arms straighten fully and feel the stretch before each rep.']
    ],
    stop: ['Sharp pain in the lower back.', 'Pain at the front of the shoulder.'],
    by: {
      bb: {
        grip: 'with an overhand grip, hands a little wider than shoulder-width',
        get: ['Pick the bar up from the floor or a rack with an overhand grip, hands just outside your knees, and hinge forward until your torso is about 45 degrees from the floor. Let the bar hang at your knees or just below.'],
        put: ['Set the bar on the floor or the rack by bending your knees; never drop it.']
      },
      db: {
        grip: 'with your palms facing each other',
        get: ['Pick up the dumbbell (or dumbbells) with a flat back. For a one-arm row, put one hand and the same-side knee on a bench; for a chest-supported row, lie facedown on an incline bench with your chest against the pad and let the dumbbells hang.'],
        put: ['Lower the dumbbell to the floor, or set them down on the floor next to the bench. Do not drop them.']
      },
      cable: {
        grip: 'with your palms facing each other (or overhand on a straight bar)',
        get: ['Clip a handle (a V-bar or a straight bar) to the low pulley. Sit on the bench with your feet on the foot plates and your knees slightly bent, then take the handle and sit tall with your arms straight.'],
        put: ['Let the handle return slowly until your arms are straight and then put the handle back on the floor or the rack.'],
        i: ['Sit tall: the torso moves only a little, a slight lean forward at the stretch and tall at the finish.']
      },
      mch: {
        grip: 'with your palms facing each other (or the grip the machine gives you)',
        get: ['Adjust the seat and chest pad so that the handles are level with your lower chest when your arms are straight. Sit with your chest against the pad and set a light weight.'],
        put: ['Let the handles return slowly before you let go.']
      },
      kb: {
        grip: 'by the handle',
        get: ['Pick the kettlebell up with a flat back, and hinge forward with one hand holding the handle and the other hand on your thigh or a bench.']
      },
      band: {
        grip: 'with your palms facing each other',
        get: ['Anchor the band at about waist height on a solid post, or sit and loop it around your feet. Step back until the band is under light tension and hold the ends with your arms straight.'],
        put: ['Let the band return slowly. Do not release it suddenly.']
      }
    }
  });

  G.family('invrow', {
    label: 'Inverted row', kind: 'Compound: you pull your body up', motion: 'invrow',
    idea: 'An inverted row hangs your body under a bar (or a sturdy table) and pulls your chest up to it. It trains your back and the front of your arms with your own body weight and is a stepping stone to pull-ups.',
    feel: 'You should feel it in your back and the front of your arms, with your whole body tight like a plank. If your hips sag, bend your knees or lift the bar.',
    steps: [
      'Set a bar (or find a very sturdy table) at about waist height and lie underneath it. Take hold of the bar with an overhand grip, a little wider than your shoulders.',
      'Hang with your arms straight and your body in one straight line from your head to your heels. Your heels are on the floor.',
      'Squeeze your glutes and tighten your stomach, and pull your shoulder blades back and down.',
      'Pull your chest up to the bar by bending your elbows and squeezing your shoulder blades together. Keep your body straight.',
      'Lower yourself slowly until your arms are straight again.'
    ],
    breathe: 'Breathe out as you pull up and breathe in as you lower.',
    load: 'If it is too hard, set the bar higher (a more upright body is easier) or bend your knees. If it is too easy, lower the bar or put your feet on a bench.',
    i: {
      set: ['The bar is at about waist height, your heels are on the floor, and your body is straight under the bar.', 'Grip a little wider than the shoulders, with your hands over the bar.'],
      steps: [
        'Pull your shoulder blades back first, then bend your elbows to bring your chest to the bar.',
        'Keep your body straight; if your hips sag, stop the set.',
        'Lower slowly to full arm extension.'
      ],
      cues: ['Straight as a plank', 'Chest to the bar', 'Squeeze the shoulder blades', 'Slow lowering']
    },
    a: {
      pos: 'The more horizontal your body, the harder the row. A lower bar and feet raised on a bench make it harder; bent knees make it easier. Keep the glutes tight and a slight posterior pelvic tilt so the body acts as one plank.',
      path: 'Pull the chest to the bar (or the bar to the lower chest) with the elbows at about 45 degrees to the torso. Lower to a full hang with the shoulder blades protracted.',
      brace: 'Keep the trunk braced throughout; breathe out as you pull.',
      tempo: 'A 1 to 2 second pull, a pause with the chest on the bar and a 2 to 3 second lowering.',
      notes: ['A suspension trainer or rings let you change the angle of the hands during the pull.', 'Use a very sturdy table or bar: check that it will not tip or slide.'],
      prog: 'Progress by lowering the bar, elevating the feet, adding a pause at the top, or adding weight to your body.'
    },
    mist: [
      ['Letting the hips sag', 'The lower back arches and the pull becomes a sloppy lift.', 'Squeeze your glutes and keep your body straight; bend your knees if you need to.'],
      ['Using a table or bar that is not sturdy', 'It can tip or slide when you pull.', 'Check the bar or table with a firm push and tug before you hang from it.'],
      ['Pulling with the arms only', 'The biceps tire before the back.', 'Start the pull by squeezing your shoulder blades together.']
    ],
    stop: ['Sharp pain in the shoulder or the elbow.', 'The bar or table moves.'],
    by: {}
  });

  G.family('pulldown', {
    label: 'Pulldown', kind: 'Compound: you pull down toward your chest', motion: 'pulldown',
    idea: 'A pulldown pulls a bar (or handles) from above down to your upper chest while you sit. It trains your lats, the broad muscles down the sides of your back, and is a good way to build toward pull-ups.',
    feel: 'You should feel it in the sides of your back with your arms helping. If your arms burn first, think of pulling with your elbows, not your hands.',
    steps: [
      'Adjust the thigh pads so that your legs are held firmly. Take the bar with your hands a little wider than your shoulders (or the handles for your version) and sit down.',
      'Sit tall and lean back very slightly, with your chest up and your shoulders down away from your ears.',
      'Pull the bar down toward your upper chest by driving your elbows down and back. Keep your torso still.',
      'When the bar reaches the top of your chest, squeeze your lats for a second.',
      'Let the bar rise slowly until your arms are straight and you feel a stretch in your lats, then pull again.'
    ],
    breathe: 'Breathe out as you pull down and breathe in as the bar rises.',
    load: 'Start with a weight that lets you do smooth reps without leaning far back. If the reps get easy, add weight.',
    i: {
      set: ['Thighs snug under the pads, a slight backward lean (about 10 to 15 degrees), chest up.', 'A grip a little wider than the shoulders (wide), or shoulder-width (close or neutral).'],
      steps: [
        'Start the pull by pulling your shoulders down and back, then drive the elbows toward your back pockets.',
        'Bring the bar to the top of your chest and squeeze the lats.',
        'Control the bar back up to straight arms with a full stretch.',
        'Do not swing or lean back and forth to heave the weight.'
      ],
      cues: ['Elbows to your back pockets', 'Chest up', 'Shoulders down', 'Control the way up', 'Do not swing']
    },
    a: {
      pos: 'A grip just beyond shoulder width with a neutral or overhand hand position works the lats well; closer and neutral grips use more of the arms and the lower lats. Lean back only slightly and keep the ribs down.',
      path: 'The elbows travel down and slightly back along the sides of the torso until the bar is at the top of the chest. Return to a full overhead stretch with the shoulder blades elevating naturally.',
      brace: 'Sit tall, hold the trunk steady and exhale as you pull. Do not use the torso to throw the bar down.',
      tempo: 'A 1 to 2 second pull, a 1 second squeeze and a 2 to 3 second return. Moderate reps work well.',
      notes: ['Pulling the bar behind the neck is not needed and puts the shoulders in a vulnerable spot: pull to the front.', 'A pulldown teaches the pattern for the pull-up: when you can pull down about your own body weight with ease, try assisted pull-ups.'],
      prog: 'Add small amounts of weight, and slow the return before you add weight.'
    },
    mist: [
      ['Leaning way back and swinging', 'The torso does the work and the lats do less.', 'Lean back only slightly and use a lighter weight.'],
      ['Pulling the bar behind the neck', 'It puts the shoulders in a weak position and strains the neck.', 'Pull the bar to your upper chest instead.'],
      ['Letting the shoulders hunch up', 'The upper traps take over.', 'Pull your shoulders down first.'],
      ['Letting the bar yank your arms up', 'You lose the stretch under control and risk a shoulder strain.', 'Let the bar rise slowly under control.']
    ],
    stop: ['Pain in the shoulder, especially at the top of the stretch.', 'Neck pain.'],
    by: {
      mch: {
        get: ['Adjust the thigh pad so that it holds your legs firmly when you are seated. Stand up, take the bar and sit down with your arms straight, then lean back slightly. Set a light weight.'],
        put: ['Let the bar rise to the top slowly, stand up and let it go gently.']
      },
      cable: {
        get: ['Clip the bar or the handles to the high pulley. Sit down with your thighs under the pads, and hold the attachment with straight arms.'],
        put: ['Let the weight stack come to rest gently.']
      },
      band: {
        get: ['Anchor the band high above you (a door anchor or a pull-up bar). Kneel or sit with the band in front of you and hold the ends with your arms straight.'],
        put: ['Let the band return slowly. Do not release it suddenly.']
      }
    }
  });

  G.family('pullup', {
    label: 'Pull-up and chin-up', kind: 'Compound: you pull your body up', motion: 'pullup', grip: 'with your palms facing away from you (an overhand grip)',
    idea: 'A pull-up (hands facing away) or chin-up (hands facing you) pulls your body up until your chin is above a bar. It is one of the best exercises for your back, lats and arms, using only your body weight.',
    feel: 'You should feel it in the sides of your back and the front of your arms. If your shoulders pinch, lower yourself a little less.',
    steps: [
      'Take hold of the bar {grip}, with your hands a little wider than your shoulders (for a chin-up, about shoulder-width). Hang with your arms straight and your feet off the floor.',
      'Pull your shoulders down and back, so they are away from your ears, and tighten your stomach and glutes.',
      'Pull yourself up by driving your elbows down toward your hips, until your chin is above the bar.',
      'Pause for a second at the top, with your body still.',
      'Lower yourself slowly until your arms are straight again.'
    ],
    breathe: 'Breathe out as you pull up and breathe in as you lower.',
    load: 'If you cannot yet do a few pull-ups, use an assist (a machine or a band) or do slow negatives: jump to the top and lower for 4 to 5 seconds. When clean reps are easy, add weight with a belt or a vest.',
    i: {
      set: ['Hands on the bar a little wider than the shoulders, a full hang with the shoulders pulled down.', 'Legs together or crossed behind you, glutes tight.'],
      steps: [
        'Start by pulling your shoulder blades down, then pull your elbows toward your hips.',
        'Go until your chin is above the bar (or your chest touches it for an advanced version).',
        'Lower under control all the way to a full hang with straight arms.'
      ],
      cues: ['Shoulders down', 'Elbows to the hips', 'Chin over the bar', 'Slow lowering', 'Full hang']
    },
    a: {
      pos: 'A pronated (overhand) grip just outside shoulder width emphasises the lats and upper back; a supinated (underhand) shoulder-width grip adds the biceps and lower lats and is usually easier. A neutral grip is easiest on the shoulders. Keep the ribs down and a slight hollow body to avoid swinging.',
      path: 'Start from a full hang with the shoulder blades neutral (not shrugged), pull the elbows down and slightly forward, and finish with the chin over the bar and the chest high. Lower back to a full hang without dropping.',
      brace: 'A tight body (glutes and abs braced) stops swinging and transfers force; exhale at the top.',
      tempo: 'A 1 to 2 second pull, a short pause and a 2 to 4 second lowering. Strict reps only: stop the set when you start to kick or swing.',
      notes: ['Slow negatives are one of the best ways to build the first pull-up.', 'If your elbows hurt, try a neutral grip or reduce volume.', 'A weight belt adds load without changing the body position as much as a vest does.'],
      prog: 'Progress from band-assisted to bodyweight, then to a pause at the top, then to weighted pull-ups.'
    },
    mist: [
      ['Kicking or swinging to get up', 'Momentum takes the work off your back.', 'Keep your body still and use an assist or slow negatives.'],
      ['Cutting the range short', 'You miss the fully stretched and fully contracted positions.', 'Start from a full hang and finish with your chin over the bar.'],
      ['Shrugging up into the ears at the bottom', 'The shoulders hang on their joints.', 'Start each rep by pulling your shoulders down.'],
      ['Craning the neck to get the chin over the bar', 'It strains the neck.', 'Pull with the chest and keep your head in line with your spine.']
    ],
    stop: ['Pain at the top or the front of the shoulder.', 'Elbow pain that gets worse with each rep.'],
    by: {
      mch: {
        get: ['Set the assist weight on the machine, kneel or stand on the pad and take the handles. More assist makes it easier.'],
        put: ['Lower yourself slowly and step off carefully.']
      },
      vest: {
        get: ['Put the vest on snugly so that it cannot swing.'],
        put: ['Lower yourself to the floor and take off the vest carefully.']
      }
    }
  });

  G.family('pullover', {
    label: 'Pullover and straight-arm pulldown', kind: 'Isolation: arms sweep through an arc', motion: 'pullover',
    idea: 'A pullover (with a dumbbell) or a straight-arm pulldown (with a cable) sweeps your arms in a big arc with your elbows nearly straight. It trains your lats and the back of your chest and stretches your ribcage.',
    feel: 'You should feel your lats stretch and then squeeze. If your lower back arches, use less weight and brace your stomach.',
    steps: [
      'Set up for your version: lying across or along a bench with a dumbbell held over your chest, or standing at a high cable with a bar in your hands.',
      'Keep a slight bend in your elbows and hold it for the whole rep. Tighten your stomach so that your ribs stay down.',
      'For the dumbbell version, lower the weight back over your head in a wide arc until you feel your lats stretch. For the cable version, pull the bar down in an arc until it reaches your thighs.',
      'Bring your arms back along the same arc by squeezing your lats.',
      'Repeat for the reps on your plan.'
    ],
    breathe: 'Breathe in as your arms go back (or up) and breathe out as you bring them forward (or down).',
    load: 'Use a light weight and slow reps with your elbows still. The stretch is the point, not the weight.',
    i: {
      set: ['Elbows slightly bent and fixed, ribs down, a firm trunk.', 'For a cable version, hinge forward slightly and keep the back flat.'],
      steps: [
        'Move in a wide arc with the arms nearly straight, driven by the lats.',
        'Go down to where you feel a stretch in the lats and stop before your lower back arches.',
        'Squeeze the lats as you return along the same arc.'
      ],
      cues: ['Arms like a rope', 'Ribs down', 'Stretch the lats', 'Squeeze through the arc']
    },
    a: {
      pos: 'A stable bench position (across the bench with the upper back supported, or lengthwise) and the ribs down are vital: a flared ribcage lets the lower back take the stretch. For the cable version, a slight hinge keeps the lats lined up with the cable.',
      path: 'The arms move through the sagittal plane in a wide arc, with a fixed slight elbow bend. Stop where the lats are fully stretched but the ribs and spine are still; for the cable, finish with the hands by the thighs.',
      brace: 'Exhale on the return to keep the ribs down; keep the glutes tight on the bench version.',
      tempo: 'Go slowly into the stretch (2 to 3 seconds) and return with a squeeze.',
      notes: ['A dumbbell pullover also stretches the long head of the triceps and the chest, so it can feel different to different people.', 'The cable version keeps tension on the lats through the whole range, which a dumbbell version does not.'],
      prog: 'Increase reps first, then the weight in small steps.'
    },
    mist: [
      ['Bending the elbows into a triceps extension', 'The lats do less.', 'Keep your elbows only slightly bent, and fixed.'],
      ['Arching the lower back at the stretch', 'The ribs flare and the spine takes the stretch.', 'Tighten your stomach and go only as far as the lats feel stretched.'],
      ['Swinging the body', 'Momentum takes over.', 'Use a lighter weight and stay still.']
    ],
    stop: ['Pain in the shoulder at the bottom of the stretch.', 'Pain in the lower back.'],
    by: {
      db: {
        get: ['Sit on the end of a bench with a dumbbell standing on your thigh, then lie back so that your upper back is across the bench and your feet are flat on the floor. Hold the dumbbell by one end, over your chest, with both hands.'],
        put: ['Bring the dumbbell back over your chest, sit up and set it on the floor.']
      },
      cable: {
        get: ['Clip a straight bar or rope to the high pulley. Stand a short step back from the machine, lean forward a little, and hold the bar with your arms straight and slightly bent at the elbows.'],
        put: ['Let the bar return slowly to the starting height and let the weight come to rest gently.']
      }
    }
  });

  G.family('shrug', {
    label: 'Shrug', kind: 'Isolation: shoulders lift', motion: 'shrug',
    idea: 'A shrug lifts your shoulders straight up toward your ears while holding a weight at your sides. It trains the upper traps, the muscles between your neck and your shoulders.',
    feel: 'You should feel your traps tighten at the top and your grip work. If your neck strains, use a lighter weight.',
    steps: [
      'Stand tall with your feet hip-width apart and hold {w} at your sides (or in front of your thighs for the bar) with your arms straight.',
      'Tighten your stomach and keep your head in line with your spine.',
      'Lift your shoulders straight up toward your ears as high as you can. Do not roll them or bend your elbows.',
      'Pause for a second at the top and squeeze.',
      'Lower your shoulders slowly all the way down.'
    ],
    breathe: 'Breathe out as you shrug and breathe in as you lower.',
    load: 'Shrugs can use heavy weights, but start light. A good weight lets you do smooth reps with a pause at the top.',
    i: {
      set: ['Arms straight, a firm grip, standing tall; the weight at your sides or the bar at your thighs.'],
      steps: ['Lift the shoulders straight up as high as possible.', 'Pause and squeeze at the top.', 'Lower slowly to a full stretch.'],
      cues: ['Straight up', 'Pause at the top', 'No rolling', 'Arms straight']
    },
    a: {
      pos: 'The head stays neutral (not pushed forward) and the trunk tall. A bar in front of the thighs can be held with a double overhand grip; straps help if the grip limits you.',
      path: 'The shoulders move up and slightly back in a straight line; there is no benefit to rolling. Lower to a full stretch at the bottom.',
      brace: 'Stay braced and tall; do not use leg drive.',
      tempo: 'A 1 to 2 second lift, a 1 to 2 second pause and a 2 to 3 second lowering.',
      notes: ['The upper traps respond well to heavier loads and fairly high reps.', 'A thick bar or fat grips make this a grip workout as well.'],
      prog: 'Add small amounts of load and keep the pause.'
    },
    mist: [
      ['Rolling the shoulders in circles', 'It adds no benefit and can irritate the joints.', 'Lift straight up and lower straight down.'],
      ['Bending the elbows to help lift', 'The biceps do part of the work.', 'Keep your arms straight.'],
      ['Craning the head forward', 'It strains the neck.', 'Keep your head in line with your spine.'],
      ['Jerking the weight with the legs', 'The traps do less work.', 'Keep your legs still and use a lighter weight.']
    ],
    stop: ['Pain or tingling in the neck, or down the arm.'],
    by: {
      bb: { get: ['Pick the bar up from the floor or a rack with an overhand grip, hands just outside your thighs, and stand tall with the bar at your thighs.'], put: ['Set the bar back on the rack or lower it to the floor by bending your knees; do not drop it.'] },
      db: { get: ['Pick the dumbbells up with a flat back and stand tall with them at your sides, palms facing in.'] }
    }
  });

  G.family('upright', {
    label: 'Upright row', kind: 'Compound: elbows lift high', motion: 'upright',
    idea: 'An upright row pulls a weight up in front of your body, leading with your elbows. It trains the sides of the shoulders and the upper traps.',
    feel: 'You should feel it in the sides of your shoulders and the tops of your shoulders. Any pinching at the top of the shoulder means stop.',
    steps: [
      'Stand tall with your feet hip-width apart and hold {w} in front of your thighs with a grip a little wider than your shoulders.',
      'Tighten your stomach and keep your back straight.',
      'Lift {w} straight up along your body, leading with your elbows and keeping them higher than your hands. Stop when your elbows are about shoulder height or a little lower.',
      'Pause for a second without shrugging.',
      'Lower slowly until your arms are straight again.'
    ],
    breathe: 'Breathe out as you lift and breathe in as you lower.',
    load: 'Use a light to moderate weight with a wide grip (wider than your shoulders), with steady reps. Heavy narrow-grip upright rows are tough on the shoulders.',
    i: {
      set: ['A grip a little wider than the shoulders, the bar at your thighs, standing tall.'],
      steps: ['Lift the bar close to your body, with the elbows leading.', 'Stop when your elbows are at about shoulder height.', 'Lower slowly.'],
      cues: ['Elbows lead', 'Bar close to your body', 'Stop at shoulder height', 'No jerking']
    },
    a: {
      pos: 'A wide grip (about 1.5 shoulder widths) and the bar close to the body reduce stress on the shoulder joint. Keep the torso upright and the glutes tight.',
      path: 'The elbows rise outward and up and the bar rides up the front of the torso to the lower chest. Stopping at about nipple height keeps the shoulder in a safer position than lifting to the chin.',
      brace: 'Brace the trunk; avoid leaning back to heave the bar up.',
      tempo: 'A 1 to 2 second lift and a 2 to 3 second return. Moderate reps work well.',
      notes: ['If your shoulders pinch, swap it for a lateral raise or a cable face pull.', 'Dumbbells or an EZ bar can let your wrists find a comfortable angle.'],
      prog: 'Add small amounts of weight only if the shoulders feel fine.'
    },
    mist: [
      ['Lifting the bar to the chin', 'The shoulders are pushed into a pinching position.', 'Stop when your elbows are at about shoulder height.'],
      ['Using a narrow grip with a heavy weight', 'It puts strain on the shoulders and wrists.', 'Take a wider grip and a lighter weight.'],
      ['Jerking with the legs and back', 'Momentum takes the work off the shoulders.', 'Keep your body still and lift smoothly.']
    ],
    stop: ['Pinching or pain at the top of the shoulder.', 'Wrist pain.'],
    by: {}
  });

  G.family('backext', {
    label: 'Back extension', kind: 'Isolation: spine and hips extend', motion: 'backext',
    idea: 'A back extension lifts your upper body up from a bent-forward position, using the muscles along your spine, your glutes and your hamstrings. It trains the lower back and the whole back of your body.',
    feel: 'You should feel your glutes, hamstrings and the muscles along your spine. If you feel a pinch in your lower back, do a smaller range.',
    steps: [
      'Set up for your version: face down on a back-extension bench with your hips just over the edge of the pad and your feet secured, or lie face down on the floor.',
      'Cross your arms over your chest or put your hands behind your head. Let your upper body lower with a straight back until you are bent forward at the hips.',
      'Lift your upper body by squeezing your glutes and the muscles along your back until your body is in a straight line from your head to your heels.',
      'Stop at a straight line; do not arch past it.',
      'Lower slowly and repeat.'
    ],
    breathe: 'Breathe out as you lift and breathe in as you lower.',
    load: 'Start with body weight and steady reps. Hold a plate at your chest only when body weight feels easy.',
    i: {
      set: ['Hips just over the edge of the pad, feet secured, the body straight.', 'Hands crossed over your chest (easier) or behind your head (harder).'],
      steps: ['Lower with a straight back, bending at the hips.', 'Lift by squeezing the glutes until the body is straight.', 'Stop at a straight line and lower slowly.'],
      cues: ['Hinge at the hips', 'Squeeze the glutes', 'Stop at a straight line', 'Do not arch past it']
    },
    a: {
      pos: 'Position the pad so that the hips are free to bend. A slight rounding of the upper back is acceptable while the lower back stays neutral; a long, neutral spine in the whole movement works the glutes and hamstrings more. A 45-degree bench is gentler than a flat one.',
      path: 'The torso moves from about 60 to 90 degrees of hip flexion up to a neutral spine. Going into lumbar extension past neutral adds little and can stress the lower back.',
      brace: 'Keep the head neutral and the neck in line with the spine.',
      tempo: 'A 1 to 2 second lift, a 1 second squeeze and a 2 to 3 second lowering. Higher reps work well.',
      notes: ['This movement trains endurance of the spinal muscles, so it is useful after deadlifts and rows.'],
      prog: 'Add reps, then hold a plate, then slow the tempo.'
    },
    mist: [
      ['Arching far past a straight line', 'The lower back takes the strain.', 'Stop when your body is straight.'],
      ['Swinging up with momentum', 'The back is jerked and the muscles do less.', 'Lift smoothly and use a slower tempo.'],
      ['Craning the neck up', 'It strains the neck.', 'Keep your head in line with your spine.']
    ],
    stop: ['A pinch or sharp pain in the lower back.', 'Pain that goes down a leg.'],
    by: {
      mch: {
        get: ['Adjust the pad so that your hips are just over its edge and your feet are secured. If it is a weighted machine, set a light weight.'],
        put: ['Return to the start position slowly and step off carefully.']
      },
      bw: {
        get: ['Lie face down on a mat with your legs straight and your arms stretched out in front of you, or by your sides. Put a folded towel under your forehead if it is more comfortable.'],
        steps: [
          'Lie face down with your legs straight and your arms stretched out in front of you in a "Superman" position (or by your sides, which is easier).',
          'Gently squeeze your glutes and keep your head in line with your spine, looking at the floor.',
          'Lift your arms, chest and legs a few inches off the floor at the same time, squeezing your glutes and the muscles along your back.',
          'Hold for one or two seconds. Do not crane your neck up or arch your lower back as hard as you can.',
          'Lower slowly to the floor and repeat.'
        ],
        isteps: [
          'Lie face down with the arms long, the legs straight and the neck neutral.',
          'Squeeze the glutes first, then lift the arms, chest and legs together a few inches.',
          'Hold for a count of one or two without arching harder.',
          'Lower slowly and reset between reps.'
        ],
        mist: [['Lifting too high and craning the neck', 'It pinches the lower back and strains the neck.', 'Lift only a few inches and keep your head in line with your spine.']]
      }
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);
