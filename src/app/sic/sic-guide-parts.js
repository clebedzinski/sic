/* ============================================================================================
   SIC exercise guides - the IMPLEMENTS (what is in your hands) and the VARIATIONS (one arm, incline, close grip, ...)  (v0.8.0)
   An implement says what you need and how to pick the weight up and put it down; a family (web/sic-guide-*.js) can override any of it
   for its own movement (family.by[implementId]).  A variation adds a few lines to a guide; variation.by[familyId] overrides it for one family.
   Fields (all optional):  implement: label, noun, nounOne, w, grip, get[], put[], iset[], i[], a[], mist[], stop[], load, steps[] / isteps[] (replace the family's beginner / intermediate steps for this implement)
                           variation: n, one, grip, set[], b[], i[], a[], mist[], by{family: {...}}
   ============================================================================================ */
(function (root) {
  'use strict';
  var G = root.SICGUIDE;

  // ------------------------------------------------------------------ implements
  G.implement('none', { label: '', noun: 'the weight', w: '', get: [], put: [] });

  G.implement('bw', {
    label: 'Body weight', noun: 'your body', w: 'Nothing but your body and a little floor space. A mat or towel is nice for anything done on the floor.',
    get: [], put: [],
    mist: [['Rushing through the reps', 'Without a weight to slow you down, it is easy to use speed instead of muscle, and the muscles do less work.', 'Count a slow two seconds up and three seconds down so each rep is a real one.']]
  });

  G.implement('bb', {
    label: 'Barbell', noun: 'the bar',
    w: 'A barbell with weight plates on each end, and collars (clips) so the plates cannot slide off. Load both sides with the same weight. Heavy sets need a rack with safety arms, or a spotter.',
    get: ['Load the same plates on both ends of the bar and fit the collars.', 'Check that nothing is in your way before you pick the bar up.'],
    put: ['Finish with the bar under control. Set it back on the rack or lower it to the floor; never drop it from a height.'],
    i: ['Check that the plates are even and the collars are tight before every set.'],
    a: ['Mixed or worn plates can shift the balance of the bar; check that the loading is the same on both sides, including the thickness of the plates.'],
    mist: [['Uneven or loose plates', 'The bar tips to one side and a plate can slide off in the middle of a rep.', 'Load both sides with the same plates and always use collars.']]
  });

  G.implement('db', {
    label: 'Dumbbells', noun: 'the dumbbells', nounOne: 'the dumbbell', grip: 'with your palms facing forward',
    w: 'A pair of dumbbells. Pick a weight you can control for the whole set.', wOne: 'One dumbbell. Pick a weight you can control for the whole set; your weaker side sets the limit.',
    get: ['Pick the dumbbells up one at a time. Bend your knees, keep your back flat and lift with your legs, not your back.'],
    put: ['Lower the dumbbells slowly, bend your knees and set them down on the floor or on a rack. Do not drop them from standing height.'],
    i: ['Make sure the pair weighs the same; a mismatch pulls you to one side.'],
    a: ['Each dumbbell moves on its own path. Use that freedom to find the line your joints like, and keep both sides identical.'],
    mist: [['Dropping the dumbbells at the end of a set', 'Falling dumbbells can land on your feet and yank your shoulders as they leave your hands.', 'Lower them under control and place them down. If you are too tired for that, finish the set one rep sooner.']]
  });

  G.implement('kb', {
    label: 'Kettlebell', noun: 'the kettlebell',
    w: 'A kettlebell with a smooth handle that is wide enough for your hand. If your palms sweat, a little chalk or a dry towel helps.',
    get: ['Pick the kettlebell up with a flat back: bend your knees and hips, take the handle and stand up tall.'],
    put: ['Bend your knees and hips and set the kettlebell down on the floor. Do not drop it.']
  });

  G.implement('cable', {
    label: 'Cable machine', noun: 'the handle', grip: 'with an underhand grip',
    w: 'A cable machine with the right attachment (a straight bar, a rope, or a single handle). Check that the clip on the attachment is fully closed.',
    get: ['Set the pulley to the height this exercise needs and clip on the attachment.', 'Choose a light weight (push the pin all the way into the stack) and stand far enough from the machine that there is no slack in the cable at the start.'],
    put: ['Let the weight stack come to rest gently; do not let it slam. Then put the attachment back where it belongs.'],
    i: ['Step far enough back that the cable stays tight through the whole rep.'],
    mist: [['Letting the cable go slack or the stack slam', 'A slack cable takes the tension off the muscle, and a slamming stack jerks your joints.', 'Keep a little tension all the time and control the weight on the way back.']]
  });

  G.implement('band', {
    label: 'Resistance band', noun: 'the band', grip: 'with your palms facing forward',
    w: 'A resistance band (a loop or a tube with handles) that suits the exercise. Check it for nicks or cracks first; a damaged band can snap.',
    get: ['Check the band for cracks or thin spots. Then anchor it (under your foot, around a solid post, or in a door anchor) so it cannot slip.'],
    put: ['Let the band go back slowly. Never let go of it suddenly, because it can snap back and hit you.'],
    i: ['A band gets harder the farther it stretches, so the end of the rep is the hardest part. Keep a smooth speed.'],
    a: ['Band tension climbs through the range. Adjust the load by standing farther from the anchor or by using a thicker band, and try to match the hardest part of the band to the strongest part of the movement.'],
    mist: [['Using a worn or damaged band', 'A band with nicks can snap and whip back at your face.', 'Check it before every session and replace it at the first sign of cracks.'], ['Anchoring the band where it can slip', 'If the anchor lets go, the band shoots back at you.', 'Use a solid post or a proper door anchor, and give it a hard tug before you start.']]
  });

  G.implement('mch', {
    label: 'Machine', noun: 'the handles',
    w: 'The machine for this exercise. Adjust the seat and pads to fit your body and choose the weight by pushing the pin all the way into the stack.',
    get: ['Adjust the seat and pads for your body before you start. They are usually numbered, so note your settings for next time.', 'Choose a light weight for the first set and push the pin in all the way.'],
    put: ['Finish with the weight under control, let the stack come to rest gently, and step out slowly.'],
    i: ['Write down your seat and pad settings so you can repeat them next time.'],
    a: ['A machine fixes the path. If the path does not suit you, change the seat so the joint you are training lines up with the machine\'s pivot, rather than forcing your body to fit.'],
    mist: [['Skipping the seat and pad adjustment', 'The machine then moves your joints along a path made for someone else.', 'Spend a minute on the settings before the first set.']]
  });

  G.implement('smith', {
    label: 'Smith machine', noun: 'the bar',
    w: 'A Smith machine: a barbell fixed on rails so that it only moves up and down. Twisting the bar hooks it onto the posts. Load the same plates on both ends.',
    get: ['Set the safety stops so they catch the bar below the lowest point of your rep.', 'Load the same plates on both ends and secure them.'],
    put: ['At the end of every set, turn your wrists to hook the bar onto the posts.'],
    i: ['The bar cannot drift, so where you put your feet and body matters more: a little forward or back changes the load on your joints.'],
    mist: [['Forgetting the safety stops', 'If you cannot finish a rep, the bar has nowhere to go but down on you.', 'Set the stops before the first rep, below your lowest point and above your chest or hips.']]
  });

  G.implement('vest', {
    label: 'Weighted vest', noun: 'your body',
    w: 'A weighted vest that fits snugly so it cannot bounce around.',
    get: [], put: ['Take the vest off carefully and set it down; it is heavier than it looks.'],
    load: 'Start with a vest that weighs about 5 to 10 percent of your body weight and only add weight when the plain version feels easy.'
  });

  G.implement('ankle', {
    label: 'Ankle weights', noun: 'the ankle weights',
    w: 'A pair of ankle weights with straps that stay closed.',
    get: ['Strap the ankle weights on snugly above your ankle bones so they cannot slide down over your foot.'],
    put: ['Take the weights off and set them down; do not throw them.']
  });

  G.implement('wrist', {
    label: 'Wrist weights', noun: 'the wrist weights',
    w: 'A pair of wrist weights with straps that stay closed.',
    get: ['Strap the weights on snugly around your wrists so they cannot slip.'],
    put: ['Take the weights off and set them down; do not throw them.']
  });

  G.implement('slider', {
    label: 'Sliders', noun: 'the sliders',
    w: 'A pair of sliders, or two paper plates (on carpet) or two small towels (on a smooth floor). They let your feet or hands glide.',
    get: ['Put your hands or feet on the sliders on a floor where they glide smoothly but not wildly.'],
    mist: [['Using sliders on a surface that is too slippery', 'Your hands or feet can shoot out and you can fall.', 'Practise on a surface with a little grip and move slowly.']]
  });
  G.implement('partner', {
    label: 'With a partner', noun: 'your partner',
    w: 'A training partner who can hold your ankles or steady your body.',
    get: ['Tell your partner exactly where to hold and what you are going to do, and agree on a word that means stop.']
  });
  G.implement('box', {
    label: 'Box or bench', noun: 'your body',
    w: 'A sturdy box, step or bench that cannot slide or tip.',
    get: ['Test the box first: put your weight on it and push it to be sure that it is stable.']
  });
  G.implement('ball', {
    label: 'Stability ball', noun: 'the ball',
    w: 'A stability (exercise) ball that suits your size: when you sit on it, your thighs should be about level with the floor. It should be firm, not overinflated.',
    get: ['Check that the ball is firm and that the floor around you is clear and not slippery.'],
    mist: [['Using a ball with too little air, or on a slippery floor', 'The ball squashes or shoots out from under you.', 'Inflate it to the recommended pressure and use it on a non-slip floor.']]
  });
  G.implement('bosu', {
    label: 'Balance trainer', noun: 'the balance trainer',
    w: 'A balance trainer (half dome) with a flat base, placed on a non-slip floor.',
    get: ['Set the balance trainer on a clear, non-slip floor and hold something steady while you find your balance.']
  });
  G.implement('sheet', {
    label: 'Sheet or towel', noun: 'the sheet',
    w: 'A large sheet or a sturdy towel, plus an anchor: a solid pole, a chin-up bar, or the top of a sturdy door (close the door on the sheet so that it wedges in).',
    get: ['Loop or drape the sheet over the anchor with the two ends hanging evenly. Give it several hard tugs to make sure it cannot slip, then wrap the ends around your hands.'],
    put: ['Come back to standing before you let go of the sheet.'],
    mist: [['Using an anchor that is not secure', 'If the sheet slips or the door gives way, you fall.', 'Use a solid pole or bar, or a sturdy door, and test the sheet with a hard pull first.']]
  });
  G.implement('rings', {
    label: 'Rings or straps', noun: 'the rings',
    w: 'A pair of gymnastic rings or suspension straps hung from a solid anchor, with both sides at the same length.',
    get: ['Hang the rings or straps from a solid anchor at the height this exercise needs. Adjust both sides to the same length and give them a hard pull to test.'],
    mist: [['An anchor that is not solid', 'The rings can pull free and drop you.', 'Use a beam or bar that you know will hold you, and test it first.']]
  });
  G.implement('med', {
    label: 'Medicine ball', noun: 'the medicine ball',
    w: 'A medicine ball of a weight you can control: a light one (2 to 4 kg) is plenty to begin with.',
    get: ['Pick the ball up with both hands and hold it at your chest.']
  });
  G.implement('sandbag', {
    label: 'Sandbag', noun: 'the sandbag',
    w: 'A sandbag with handles, or a sturdy duffel bag filled with sand or similar weight and closed securely.',
    get: ['Pick the bag up with a flat back: bend your knees and hips, take hold and stand up tall.'],
    put: ['Bend your knees and hips and set the bag down on the floor. Do not drop it.']
  });
  G.implement('plate', {
    label: 'Weight plate', noun: 'the plate',
    w: 'A weight plate with a grip that is comfortable to hold, such as the rim or the cut-out handles.',
    get: ['Pick the plate up by the rim with both hands, bending your knees and keeping your back flat.']
  });
  G.implement('dowel', {
    label: 'Broomstick', noun: 'the stick',
    w: 'A broomstick or a light bar (or dowel).',
    get: ['Hold the stick across your back or in front of you as the exercise needs.']
  });
  G.implement('wheel', {
    label: 'Ab wheel', noun: 'the wheel',
    w: 'An ab wheel with handles that are comfortable to hold, and a mat to kneel on.',
    get: ['Kneel on a mat with the wheel on the floor in front of you.']
  });
  G.implement('trap', {
    label: 'Trap bar', noun: 'the bar',
    w: 'A trap (hex) bar: a hexagonal frame that you stand inside, with handles at your sides. Load the same plates on both ends and use collars.',
    get: ['Load the same plates on both sides and fit the collars. Stand in the middle of the frame with your feet hip-width apart.'],
    put: ['Set the bar down on the floor under control; do not drop it.']
  });

  // ------------------------------------------------------------------ variations
  G.variation('one', {
    n: 'One side at a time', one: true,
    b: ['Do all your reps with one side first, then switch. Wherever the steps say "arms" or "legs", it means the working side. Keep your other hand on your hip or on something steady so your body does not twist.'],
    i: ['Do all the reps on one side, then the other. Start with your weaker side and match the reps on the stronger side.'],
    a: ['Single-sided work lets you find and fix imbalances: start with the weaker side, match its reps on the other, and resist the urge to rotate your body to cheat the last reps.'],
    mist: [['Twisting or leaning to finish the set', 'Leaning away from the working side lets your spine and hips take over, and the target muscle gets less work.', 'Stay square to the front and stop the set one rep earlier.']]
  });

  G.variation('alt', {
    n: 'Alternating',
    b: ['Take turns: one side goes through a full rep while the other rests, then switch. Count one rep for each side.'],
    i: ['Finish each rep on one side before the other starts. The resting side stays still instead of helping.'],
    a: ['Alternating gives each side a short rest between reps, so you can use a heavier load than with both sides together; keep the trunk still while the working side moves.']
  });

  G.variation('neutral', {
    n: 'Neutral (hammer) grip', grip: 'with your palms facing each other, like holding a hammer',
    b: ['Your palms stay facing each other the whole way. This grip is usually kinder to the shoulders and elbows.'],
    i: ['A neutral grip is usually the easiest on the shoulder and elbow, and it moves some of the work to the forearm and the muscle under the biceps.'],
    a: ['With a neutral grip the forearm rotates less, so the brachioradialis (the forearm muscle you see on top) and the brachialis share more of the load, and a thicker handle will challenge your grip further.']
  });

  G.variation('incline', {
    n: 'On an incline bench', by: {
      curl: {
        set: ['Set an adjustable bench to about 45 to 60 degrees and sit back so your head and back are supported. Let your arms hang straight down behind your body.'],
        b: ['Because your arms hang behind you, your biceps starts out stretched. Go lighter than you would standing.'],
        i: ['Keep your shoulder blades on the bench and your elbows pointing at the floor. If your elbows slide forward, lower the weight.'],
        a: ['The hanging position loads the biceps at its longest length, which is a strong growth stimulus, but it also puts the front of the shoulder into extension: start light and stop if the front of the shoulder complains.'],
        mist: [['Letting your elbows slide forward', 'The stretch is what makes this version special, and it disappears when the elbows travel.', 'Keep your upper arms hanging straight down and move only the forearms.']]
      },
      hpress: {
        set: ['Set the bench to a low incline of about 30 degrees (two or three notches up from flat).'],
        b: ['On a low incline your upper chest works more than on a flat bench. The weight will feel heavier, so start lighter.'],
        i: ['A bench angle of about 30 degrees keeps the work on the upper chest. Steeper than about 45 degrees turns it more and more into a shoulder press.'],
        a: ['Match the touch point to the angle: it moves up toward the collarbone area as the bench steepens, and the forearms stay vertical at the bottom. Keep your shoulder blades pinned on the bench.']
      }
    }
  });

  G.variation('front', {
    n: 'Front-loaded', by: {
      squat: {
        set: ['Rest the bar across the front of your shoulders, high up near your collarbones, with your elbows pointing forward and up and your fingertips (or a crossed-arm hold) steadying the bar.'],
        b: ['Front squats keep your body more upright. Start with a much lighter bar than your back squat.'],
        i: ['Keep the elbows high the whole time; if they drop, the bar rolls forward. Chest tall, knees pushing out over the toes.'],
        a: ['The front-loaded bar demands more upper-back strength and ankle and hip mobility, and the shelf of the shoulders must stay level. If the clean grip hurts your wrists, use the crossed-arm hold.'],
        mist: [['Letting the elbows drop', 'The bar then slides off your shoulders, or you round forward to catch it.', 'Lift your elbows up and drive your chest up before you start to stand.']]
      }
    }
  });

  G.variation('goblet', {
    n: 'Held in front (goblet)', by: {
      squat: {
        set: ['Hold the weight against your chest with both hands, elbows pointing down. A dumbbell is held upright by one end; a kettlebell by the sides of the handle.'],
        b: ['Holding the weight in front helps you stay upright and makes it easier to sit down between your legs. It is a great way to learn the squat.'],
        i: ['Keep the weight tight against your chest. At the bottom, push your elbows against the insides of your knees to open your hips.'],
        a: ['The front load counterbalances your torso, so you can sit deeper with an upright back. It is a good diagnostic for your natural stance: if the bottom position is comfortable here, use the same foot width for heavier squats.']
      }
    }
  });

  G.variation('side', {
    n: 'On your side', by: {
      plank: {
        set: ['Lie on your side with your forearm on the floor and your elbow directly under your shoulder. Stack your feet, or put one foot in front of the other for extra balance.'],
        b: ['Lift your hips so your body makes one straight line from head to heels, with your free hand on your hip or reaching to the ceiling. Hold, then do the other side. If it is too hard, bend your knees and stay on the knees instead of the feet.'],
        i: ['Push the floor away with your forearm so you do not sink into your shoulder. Keep the hips stacked and level with your body, not rolling forward or back.'],
        a: ['The side plank trains the sides of the trunk and the outer hip against sideways bending. Keep the top hip stacked over the bottom one, ribs down, and the neck in line; to progress, lift the top leg or add a row or a hip dip.']
      }
    }
  });

  G.variation('weighted', {
    n: 'With added weight',
    b: ['Add weight only when the plain version feels easy and your form stays the same.'],
    i: ['Add the weight in small steps; keep the same form and the same range of motion as the unweighted version.'],
    a: ['Treat added load like any other progression: change one thing at a time, and keep the position identical to the unloaded version.']
  });
})(typeof window !== 'undefined' ? window : globalThis);
