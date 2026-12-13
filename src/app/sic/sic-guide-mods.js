/* ============================================================================================
   SIC exercise guides - more VARIATIONS (v0.8.0): the small changes that make one exercise a different one (hack, walking, rear foot raised, wide grip, lying, preacher ...).
   A variation adds a few lines to the guide; where it matters for only one family, the text sits under `by`. Own-words instruction.
   Fields: n (label), one (single-sided), grip, set[], b[] (beginner), i[] (intermediate), a[] (advanced), mist[[title, why, fix]], by{family:{...}}
   ============================================================================================ */
(function (root) {
  'use strict';
  var G = root.SICGUIDE, V = G.variation;

  // ------------------------------------------------------------------ legs
  V('hack', {
    n: 'Hack squat',
    set: ['Put your shoulders under the pads and your feet low on the platform, about shoulder-width apart, with your back flat against the backrest.'],
    b: ['The sled runs on an angle with your back supported. A lower foot position and a deep knee bend work the front of the thighs more than a regular leg press.'],
    i: ['Keep your heels down and your lower back against the pad, and stop before your hips tuck under at the bottom.'],
    a: ['A low, narrow foot position keeps the load on the quads and the knee; moving the feet higher shifts it to the glutes. Keep the ribs down and the pelvis flat on the pad.']
  });
  V('walk', {
    n: 'Walking',
    b: ['Instead of stepping back to the start, step forward into the next lunge, so you travel forward. Each step counts as one rep, so you need a clear path of 5 to 10 metres.'],
    i: ['Keep the torso tall as you travel and push off the front foot to bring the back leg through. Take the same length of step each time.'],
    a: ['Walking lunges add a lot of balance and hip control; keep the stride long enough that the front shin stays near vertical, and do not let the trunk bob up and down.']
  });
  V('bulgarian', {
    n: 'Rear foot raised',
    set: ['Stand about two foot-lengths in front of a bench and rest the top of one foot (or your toes) on it behind you. Your front foot is flat on the floor.'],
    b: ['Your back foot is only a kickstand: about four fifths of the work should be done by your front leg. Lower straight down until the front thigh is about level with the floor.'],
    i: ['If the front knee travels far over the toes, move the front foot farther from the bench. Keep the pelvis square and the torso tall (or lean slightly forward for more glute).'],
    a: ['A longer distance from the bench and a forward lean shift the work toward the glute and hamstring; a shorter distance and an upright torso favour the quad. Start with the weaker side and match reps.'],
    mist: [['Standing too close to the bench', 'The front knee gets pushed far forward and the hips cannot go down.', 'Step the front foot farther away until your front shin stays near vertical at the bottom.']]
  });
  V('split', {
    n: 'Split squat',
    b: ['Stay in the same split stance for the whole set and move only up and down. Your feet do not step.'],
    i: ['Keep the front foot flat and the back heel up. Drive up through the front heel and mid-foot.'],
    a: ['A static split squat is the base for lunges and Bulgarian split squats: use it to learn how far you can go without the pelvis tucking or the knee caving.']
  });
  V('reverse', {
    n: 'Reverse',
    by: {
      lunge: {
        n: 'Reverse (step back)',
        b: ['Step backward instead of forward, and sink straight down. Stepping back is usually easier on the knees and easier to balance.'],
        i: ['Step back far enough that your front shin is near vertical at the bottom, and push through the front heel to return to standing.'],
        a: ['Reverse lunges bias the glute and hamstring of the front leg and are kinder to the front knee than forward lunges. Keep the pelvis level as the back foot lands.']
      },
      legraise: {
        n: 'Reverse crunch',
        b: ['Lie on your back with your knees bent over your hips and your hands by your sides (or holding something behind your head). Curl your hips up off the floor, lifting your knees toward your chest, then lower slowly. Do not swing your legs.'],
        i: ['The movement is a curl of the pelvis, not a swing of the legs: lift the hips only a few inches and lower under control.'],
        a: ['A short, controlled posterior pelvic tilt is the whole movement; keep the hip angle fixed and the range small so that the abs, and not momentum, lift the hips.']
      },
      curl: {
        n: 'Reverse curl',
        grip: 'with an overhand grip (palms facing down)',
        b: ['Hold the weight with your palms facing down. This works the forearm and the muscle under the biceps more, so use a lighter weight than for a normal curl.'],
        i: ['Keep the wrists straight and the elbows pinned; an overhand grip trains the brachioradialis and the forearm extensors as well.']
      }
    }
  });
  V('sleg', {
    n: 'Single-leg',
    by: {
      hinge: {
        set: ['Stand on one leg with a soft bend in the knee. Hold on to a wall or a rail for balance until you are steady.'],
        b: ['Hinge forward from your hip and let the other leg lift straight back behind you. Your back and the lifted leg make a straight line, like a see-saw. Your hips stay level and square to the floor.'],
        i: ['Keep the standing knee soft and fixed, the hips level and the back flat. Reach until the torso and back leg are about parallel to the floor, or as far as you can with a flat back.'],
        a: ['Single-leg hinges train the hip stabilisers as well as the hamstring and glute of the standing leg. Hold the weight on the opposite side to the working leg to challenge them more.'],
        mist: [['Letting the hips open up', 'The hip of the lifted leg turns up to the ceiling and the glute of the standing side works less.', 'Keep both hip bones pointing at the floor as you hinge.']]
      }
    }
  });
  V('donkey', {
    n: 'Donkey kick',
    b: ['Get on your hands and knees. Keep your knee bent at 90 degrees and lift your heel toward the ceiling until your thigh is in line with your back. Keep your back flat.']
  });
  V('standing', {
    n: 'Standing',
    by: {
      calf: {
        b: ['Stand with your knees straight (not locked). Because the knee is straight, the larger calf muscle on the back of the lower leg does most of the work.'],
        i: ['A straight-knee calf raise loads the bigger calf muscle (gastrocnemius); use the seated version for the muscle beneath it (soleus).'],
        a: ['With the knee extended, the gastrocnemius is at a long length and produces force well; the soleus works in both positions but is the main worker when the knee is bent.']
      },
      legcurl: {
        b: ['Stand tall and hold on to a wall or a chair. Bend your knee and curl your heel toward your butt without moving your thigh forward or back.'],
        i: ['Keep the thigh still and vertical; only the lower leg moves. A forward lean lets the hip flexors help.']
      }
    }
  });
  V('legpress', {
    n: 'On the leg press',
    by: {
      calf: {
        set: ['Sit in the leg press with your back flat on the pad and press the platform until your legs are almost straight (not locked). Put the balls of your feet on the bottom edge of the platform, with your heels hanging free.'],
        b: ['Keep your legs almost straight the whole time and move only your ankles: let your toes come back toward you, then press them forward like pushing a gas pedal.'],
        i: ['Do not let the knees lock and always keep the safety handles in place; stop the set if your feet slide off.'],
        a: ['A heavy leg press makes a good calf load because your trunk is supported and you can use a big range at the ankle; keep the knees softly bent so the load stays in the muscle.'],
        mist: [['Locking the knees under a heavy load', 'The knee joint takes the force.', 'Keep a soft bend in the knees and use a lighter weight.']]
      }
    }
  });
  V('seated', {
    n: 'Seated',
    b: ['You sit for this one, with your back supported by a bench or a pad. That lets you focus on the working muscle and take the balance out of the exercise.'],
    by: {
      calf: {
        b: ['Sit with your knees bent at about 90 degrees and the balls of your feet on the platform. With the knees bent, the calf muscle underneath the big one (soleus) does most of the work.'],
        i: ['A bent-knee calf raise works the soleus, a flat muscle under the larger calf muscle; use a heavier weight and slower reps for it.'],
        a: ['Bent-knee positions shorten the gastrocnemius so that it cannot produce much force, which leaves the soleus to do the work. Use a full stretch and a pause at the bottom.']
      },
      vpress: {
        b: ['Sit with your back supported against the bench pad. The support makes the press more stable and takes the balance out of it, but it also means that your trunk works less.'],
        i: ['Keep your lower back and your upper back against the pad and your glutes on the seat; do not arch to push up.']
      },
      row: {
        b: ['Sit tall on the bench with your feet on the foot plates and your knees slightly bent.'],
        i: ['Keep your torso nearly upright: a small lean forward at the stretch and a tall finish; do not rock to move the weight.']
      }
    }
  });
  V('floor', {
    n: 'On the floor',
    b: ['You lie on the floor instead of a bench. When your upper arms touch the floor, you stop. This protects your shoulders and shortens the range.'],
    i: ['Pause when the backs of your upper arms touch the floor, then press. Keep both feet planted flat on the floor with the knees bent, which protects your lower back.'],
    a: ['The floor removes the leg drive and limits the range of the shoulder, which is why a floor press is kinder to the shoulders and reveals pressing strength at the top of the range.']
  });

  // ------------------------------------------------------------------ push
  V('chest', {
    n: 'Chest emphasis',
    b: ['Lean your body forward a little and let your elbows flare out slightly. This puts more of the work on your chest.'],
    i: ['Lean the torso forward about 30 degrees and lower until you feel a stretch across the chest, with the elbows slightly out.']
  });
  V('triceps', {
    n: 'Triceps emphasis',
    b: ['Stay upright and keep your elbows close to your sides. This puts more of the work on the backs of your arms.'],
    i: ['Keep the torso upright, the elbows pointing back and close to the body.']
  });
  V('feetup', {
    n: 'Feet raised',
    b: ['Put your feet on a bench or a box, with your hands on the floor. The higher your feet, the more of your weight is on your hands and shoulders and the harder the push-up gets.'],
    i: ['Keep the body in a straight line from the shoulders to the feet. A higher box shifts more work to the shoulders and the upper chest.']
  });
  V('crossover', {
    n: 'High to low',
    b: ['Set the pulleys high. Bring the handles down and together in front of your hips, as if hugging a barrel, with a slight bend in your elbows.'],
    i: ['Step forward until you feel a stretch with the arms out; lean forward slightly from the hips and bring the hands together at about belt level.']
  });
  V('lowhigh', {
    n: 'Low to high',
    b: ['Set the pulleys low. Sweep the handles up and together to about chin height, with a slight bend in the elbows. This works the upper chest.'],
    i: ['Start with the hands near the hips and lift in an arc to eye or chin height, with the elbows soft and the chest lifted.']
  });
  V('arnold', {
    n: 'Arnold (rotating) press',
    b: ['Start with the dumbbells at chest height and your palms facing you. As you press up, turn your palms to face forward. Reverse it as you lower.'],
    i: ['The rotation keeps tension on the front delts across a longer range. Go lighter than your normal dumbbell press and keep the movement smooth.']
  });
  V('pike', { n: 'Pike (hips high)' });
  V('bent', { n: 'Bent over' });
  V('row', {
    n: 'Rowing version',
    b: ['Pull the weight toward your chest with your elbows pointing out to the sides at about shoulder height. This works the back of the shoulders and the muscles between the shoulder blades more than a normal row.'],
    i: ['Keep the elbows at about 90 degrees from the torso and the forearms vertical, and pull until the upper arm is level with the back.']
  });
  V('pullapart', {
    n: 'Pull-apart',
    b: ['Hold a band in front of you at chest height with your arms straight, and pull it apart until your arms are out to the sides. Squeeze your shoulder blades together.'],
    i: ['Keep the arms straight and level with the chest, and pull the band to the chest. Do not shrug.']
  });
  V('prone', { n: 'Face down' });
  V('snowangel', {
    n: 'Reverse snow angel',
    b: ['Lie face down with your arms by your sides and your palms facing down. Lift your arms slightly and sweep them in a wide arc up toward your head, then back to your hips, like making a snow angel. Keep your arms hovering just off the floor.'],
    i: ['Keep the neck neutral and the arms an inch or two off the floor; the shoulder blades draw down as the arms sweep.']
  });
  V('ez', {
    n: 'EZ bar',
    grip: 'on the angled parts of the bar',
    b: ['The curved bar lets your wrists sit at a more comfortable angle than a straight bar.']
  });
  V('preacher', {
    n: 'Preacher (on a pad)',
    set: ['Sit with your armpits against the top of the angled pad and the backs of your upper arms resting on it. Your chest stays against the pad.'],
    b: ['The pad stops you from swinging, so it is a very strict curl. Lower the weight all the way down until your arms are almost straight, but do not let it drop at the bottom.'],
    i: ['Lower slowly into the stretch and stop before your elbows hyperextend. Keep the upper arms on the pad and the shoulders down.'],
    a: ['The preacher position loads the biceps at a long length and removes cheating, so use a lighter weight than your standing curl and control the bottom of the rep: a fast drop into the stretch can strain the biceps tendon.'],
    mist: [['Dropping the weight at the bottom', 'The elbow and the biceps tendon take a shock.', 'Lower slowly and stop just short of locking out.']]
  });
  V('rope', { n: 'Rope', b: ['A rope lets you pull the ends apart at the bottom, which gives a stronger squeeze at the end.'] });
  V('overhead', {
    n: 'Overhead',
    b: ['Raise your arms overhead with your elbows pointing forward and up, and lower the weight behind your head by bending only the elbows. Keep your ribs down so that your back does not arch.'],
    i: ['Keep the upper arms close to the ears and still; the overhead position stretches the long head of the triceps for a stronger stimulus.'],
    mist: [['Flaring the elbows out to the sides', 'The shoulders take over and the elbows are strained.', 'Keep the elbows pointing forward and close together.']]
  });
  V('machine', { n: 'Machine' });
  V('lying', {
    n: 'Lying down',
    b: ['Lie on a bench with your arms straight up above your chest. Lower the weight toward your forehead (or just behind your head) by bending only your elbows, then straighten them again.'],
    i: ['Keep the upper arms fixed (vertical, or angled slightly back past the head) and lower under control; stop the weight just above the forehead.'],
    mist: [['Letting the elbows drift outward or the upper arms move', 'It turns into a press or a pullover and takes the work off the triceps.', 'Keep the upper arms fixed and the elbows pointing forward.']]
  });
  V('close', {
    n: 'Close grip',
    by: {
      hpress: {
        b: ['Place your hands about shoulder-width apart (not closer) and keep your elbows close to your sides. This puts more of the work on the triceps.'],
        i: ['A shoulder-width grip with the elbows tucked loads the triceps; a grip that is much narrower strains the wrists.']
      },
      pulldown: {
        b: ['Use a narrow grip (hands close together). The movement works the lower part of the lats and the arms more.'],
        i: ['Pull the elbows down and back; keep the chest up.']
      },
      row: {
        b: ['Use the close-grip handle (the V-bar), so that your elbows stay close to your body and the lower part of the back works more.']
      }
    }
  });
  V('diamond', {
    n: 'Diamond hands',
    b: ['Put your hands under your chest so that your thumbs and index fingers form a diamond. Keep your elbows close to your sides as you lower. This works the triceps more.'],
    i: ['Keep the elbows tucked and the body in a straight line; if the wrists complain, place the hands a bit wider.']
  });
  V('bench', {
    n: 'On a bench',
    b: ['Sit on the edge of a bench with your hands next to your hips and your legs out in front. Slide your hips off the bench, keep your back close to it, and lower until your elbows bend to about 90 degrees. Do not go deeper; the front of the shoulder takes a lot of strain.'],
    i: ['Keep the shoulders down and the back close to the bench; stop at 90 degrees of elbow bend. Bend your knees for an easier version.'],
    mist: [['Dropping too low or sliding far from the bench', 'It strains the front of the shoulder.', 'Keep your back close to the bench and stop at 90 degrees.']]
  });

  // ------------------------------------------------------------------ pull
  V('pendlay', {
    n: 'Pendlay (from the floor)',
    b: ['The bar rests on the floor after every rep. Keep your torso almost parallel to the floor and pull the bar quickly to your lower chest, then lower it back to the floor.'],
    i: ['Reset your back at the bottom each rep, then pull the bar fast. The torso stays still and nearly horizontal.'],
    a: ['The dead stop removes the stretch-shortening rebound and makes the pull more explosive and strict; keep the bar path close to the legs and the back angle fixed.']
  });
  V('supported', {
    n: 'Chest supported',
    b: ['Lie face down on an incline bench with your chest against the pad. Your lower back rests, so you cannot cheat with your hips, and the back does all the work.'],
    i: ['Set the bench at about 30 to 45 degrees and keep your chest on the pad; let the arms hang to a full stretch and pull to your lower ribs.']
  });
  V('wide', {
    n: 'Wide grip',
    by: {
      row: { b: ['Use a wide grip. Your elbows flare out more, which works the upper back and rear shoulders more.'] },
      pulldown: { b: ['Use a wide grip, hands well outside the shoulders. It works the upper lats and the upper back more.'] }
    }
  });
  V('chin', {
    n: 'Chin-up (palms facing you)', grip: 'with your palms facing you (an underhand grip)',
    b: ['Your hands are about shoulder-width apart and your palms face you. This grip uses the biceps more and is usually a little easier than a pull-up.'],
    i: ['An underhand grip at shoulder width includes more biceps and lower lats; keep the elbows close to the sides and the chest up.']
  });
  V('assisted', {
    n: 'Assisted',
    b: ['The machine or a band takes part of your body weight so that you can practise the pull. Use less assistance each week.'],
    i: ['Choose an assist that lets you do clean reps; use the same range and pace as an unassisted pull-up.']
  });
  V('straightarm', { n: 'Straight-arm' });
  V('superman', { n: 'Superman' });

  // ------------------------------------------------------------------ core
  V('hanging', {
    n: 'Hanging, straight legs',
    b: ['Hang from a bar with your arms straight and lift your straight legs up toward the bar. If this is too hard, bend your knees.']
  });
  V('hangingknee', {
    n: 'Hanging, knees bent',
    b: ['Hang from a bar with straight arms, bend your knees and bring them up toward your chest, curling your hips up at the top. This is easier than the straight-leg version.']
  });
  V('captain', {
    n: 'Captain\'s chair',
    b: ['Rest your forearms on the pads with your back against the backrest. Lift your knees (or legs) up and lower them slowly. The support takes the grip out of it.']
  });
  V('deadbug', {
    n: 'Dead bug',
    set: ['Lie on your back with your arms pointing straight up and your knees bent at 90 degrees over your hips.'],
    b: ['Slowly lower one arm overhead and the opposite leg toward the floor, keeping your lower back pressed down. Return and switch sides.'],
    i: ['The lowering limb stops where the lower back starts to lift off the floor; exhale as you reach.']
  });
  V('birddog', {
    n: 'Bird dog',
    set: ['Get on your hands and knees, with your shoulders stacked over your hands and your hips over your knees. Keep your back flat like a table.'],
    b: ['Reach one arm forward and the opposite leg back, so that they are in line with your back. Keep your hips level and do not let your back arch. Return and switch sides.'],
    i: ['Keep the hips square to the floor and the spine neutral; reach long, not high.']
  });
  V('bicycle', {
    n: 'Bicycle',
    b: ['Lie on your back with your hands by your ears. Bring one elbow toward the opposite knee as you straighten the other leg, then switch sides in a smooth pedalling motion. Do not pull on your neck.'],
    i: ['Rotate from the ribs, not just the elbow; keep the lower back down and the neck relaxed.']
  });
  V('chop', {
    n: 'Chop',
    b: ['Set the cable high or low and pull the handle across your body in a diagonal line, pivoting your back foot. The turn comes from your ribs, with straight arms.'],
    i: ['Keep the arms in front of the chest and drive the rotation from the trunk; the back foot pivots and the hips follow.']
  });
})(typeof window !== 'undefined' ? window : globalThis);
