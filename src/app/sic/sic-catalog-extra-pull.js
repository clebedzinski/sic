/* ============================================================================================
   SIC exercise catalog (v0.8.0) - extra exercises, PULL: pull-up family, inverted rows, pulldowns, pullovers, rows, sheet and towel work.
   ============================================================================================ */
(function (root) {
  'use strict';
  var C = root.SICCAT, X = C.X, A = C.A;

  // ---- pull-ups, from assisted to one-arm (the first five are the calisthenics program's own steps)
  A('pullup', 'bw', 'Leg-Assisted Pull-up', 'legassist', { aka: ['Leg assisted pull ups', 'Leg-Assisted Pull-Up', 'Leg-assisted pull-up'], harder: ['Pull-up'],
    pos: 'Put a chair or box under the bar and rest one foot on it, so that the chair leg gives you a little push. Pull with your arms and use the leg only as much as you need.',
    tip: 'You control how much help you get: with time, use less leg, then only the tips of your toes on the chair.' });
  A('pullup', 'bw', 'Negative Pull-up', 'eccentric', { aka: ['Eccentric pull ups', 'Eccentric Pull-Up', 'Negative Pull-Up', 'Negative pull-up', 'Eccentric pull-up'],
    ov: { own: 1,
      idea: 'A negative pull-up trains only the lowering half of a pull-up. You jump or step up so that your chin is over the bar, then lower yourself as slowly as you can. It builds the strength for a full pull-up when you cannot do one yet.',
      feel: 'You should feel your lats, biceps and forearms working hard to slow your descent.',
      steps: ['Put a box or chair under the bar (or jump up) so that you can start at the top with your chin above the bar and your hands in a grip a little wider than your shoulders.', 'Take your feet off the support and hold the top for a second, with your shoulders pulled down.', 'Lower yourself slowly, taking about 5 seconds to straighten your arms. Do not let yourself drop.', 'When your arms are straight, step back up onto the support. Do not do the pulling up with your arms.', 'Rest, then repeat for the reps on your plan.'],
      breathe: 'Breathe in at the top and breathe out slowly as you lower.',
      load: 'Do slow reps, aiming for a 5 second lowering. When 5 seconds is easy, try a few full pull-ups.',
      i: { set: ['A stable box under the bar to start from the top.'], steps: ['Start with the chin above the bar.', 'Lower for about 5 seconds, with the shoulders staying down.', 'Step up again; do not pull up with the arms.'], cues: ['Slow lowering', 'Count to five', 'Shoulders down'] },
      a: { pos: 'Start from the top position with the scapulae depressed and the body in a slight hollow.', path: 'The lowering is controlled and continuous: avoid dropping through the middle range, where the lats and biceps are weakest.', tempo: 'A 4 to 6 second eccentric with no pause at the bottom.', prog: 'Lengthen the lowering, then add a pause in the middle, then move to assisted full reps.' },
      mist: [['Dropping fast through the range', 'The elbows and shoulders take a sudden load.', 'Lower slowly, and use a longer count.'], ['Piking the legs for balance', 'You lose the straight body line.', 'Keep your legs together and a slight hollow body.']],
      stop: ['Pain in the elbow or the front of the shoulder.'] } });
  A('pullup', 'bw', 'Wide-Grip Pull-up', 'wide', { aka: ['Wide Grip Pull Ups', 'Wide-Grip Pull-Up', 'Wide Pull-Up', 'Wide grip pull ups'], easier: ['Pull-up'] });
  A('pullup', 'bw', 'Archer Pull-up', 'archer', { aka: ['Archer pull ups', 'Archer Pull-Up', 'Archer pull-up'], easier: ['Wide-Grip Pull-up'], harder: ['One-Arm Pull-Up'],
    ov: { own: 1,
      idea: 'An archer pull-up is a wide-grip pull-up where you pull toward one hand while the other arm stays straight and does only a little of the work, like the string arm of an archer. It is a big step toward the one-arm pull-up.',
      feel: 'You should feel the lat and the biceps of the pulling arm working hardest, and your trunk working to stop you swinging.',
      steps: ['Hang from the bar with a very wide overhand grip and straight arms.', 'Pull yourself up toward one hand, bending that elbow and letting your body shift to that side. The other arm stays straight, sliding along the bar.', 'Bring your chin level with your pulling hand, or as close as you can.', 'Lower yourself slowly back to the middle, then repeat to the other side.', 'Keep your legs together and your body still.'],
      breathe: 'Breathe out as you pull and breathe in as you lower.',
      load: 'Do a few reps per side (alternate sides). If it is too hard, do fewer reps each side or use a band or a foot on a chair.',
      i: { set: ['A very wide overhand grip, arms straight, body still.'], steps: ['Pull toward one hand while the other arm stays straight.', 'Lower to the middle and switch sides.'], cues: ['Pull to one hand', 'Other arm straight', 'No swinging'] },
      a: { pos: 'A wide pronated grip with the scapulae depressed and a slight hollow body.', path: 'The pulling arm does most of the work while the straight arm guides and balances; the body travels diagonally toward the working hand.', prog: 'Use less support from the straight arm (move the hand toward a towel or a band), then try the one-arm pull-up.' },
      mist: [['Bending both arms equally', 'It turns into a wide pull-up and loses the point.', 'Keep one arm straight.'], ['Swinging', 'The elbow and the shoulder take strain.', 'Pull smoothly and keep your legs together.']],
      stop: ['Pain in the elbow or shoulder.'] } });
  A('pullup', 'bw', 'Sternum Pull-up', 'sternum', { aka: ['Sternum pull ups', 'Sternum Pull-Up', 'Sternum pull-up'], easier: ['Pull-up'], harder: ['Belly-Button Pull-Up'],
    pos: 'Pull until the bar is at the level of your chest (the breastbone), not just your chin. Keep your elbows close to your body and drive them back past your shoulders.',
    tip: 'This is a stepping stone toward the muscle-up. It moves the work away from the lats and toward the muscles of the upper back and the backs of the shoulders.' });
  X('pullup', 'bw', 'Belly-Button Pull-Up', 'sternum belly', { aka: ['Belly button pull ups', 'Belly Button Pull-Up', 'Belly button pull-up'], t: 3, r: '2-5',
    pos: 'Pull higher than a sternum pull-up, until the bar reaches the level of your navel. Your elbows travel down along your sides and finish behind your torso.', tip: 'It needs a lot of pulling power and shoulder mobility. Work up to it through sternum pull-ups.' });
  X('pullup', 'bw', 'Half Pull-Up', 'half', { aka: ['Half pull ups', 'Half Pull-Up', 'Top-half pull-up'], t: 2, r: '6-10',
    pos: 'Start with your elbows bent at about 90 degrees (the middle of the range) and pull up only until your chin clears the bar, then lower back to that middle position.', tip: 'It is easier than a full pull-up because it skips the first half of the range. Use it to build strength at the top.' });
  X('pullup', 'bw', 'Close-Grip Pull-Up', 'close', { aka: ['Close grip pull ups', 'Close-Grip Pull-Up', 'Close grip pull-up'], t: 3 });
  X('pullup', 'bw', 'Neutral-Grip Pull-Up', 'neutral', { aka: ['Handlebar Pull-Up', 'Handlebar pull-up', 'Parallel-Grip Pull-Up', 'Neutral Grip Pull-Up'], tip: 'Hold parallel handles with your palms facing each other. It is the most comfortable grip for the shoulders and the elbows.' });
  X('pullup', 'bw', 'Behind-the-Neck Pull-Up', 'behindneck', { aka: ['Behind-the-neck pull-up', 'Behind the Neck Pull-Up'], t: 2, r: '5-8',
    tip: 'Pulling the bar behind your head puts the shoulder in an extreme position and needs very good shoulder mobility. Most people get the same back work with less risk from a normal pull-up to the front, so treat this as an advanced option and move slowly.' });
  X('pullup', 'bw', 'Jackknife Pull-Up', 'jackknife', { aka: ['Jackknife pull ups', 'Jackknife Pull-Up', 'Jackknife pull-up'], g: 'box', t: 2, r: '6-10',
    ov: { own: 1,
      idea: 'A jackknife pull-up uses your legs to help you pull. You put your feet on a high chair or table in front of you, with your hips bent, and push with your heels to straighten your body as you pull your chin to the bar. It is an assisted pull-up that you can adjust by how hard you push.',
      steps: ['Place a sturdy chair or table in front of and under the pull-up bar, high enough that your feet rest on it with your legs at about 90 degrees to your torso and your waist bent.', 'Hang from the bar with your arms straight and your heels on the chair.', 'Push your heels into the chair to straighten your waist while pulling your chin toward the bar.', 'Lower yourself under control, bending at the waist again, back to straight arms.', 'Reduce the push from your heels as you get stronger.'],
      breathe: 'Breathe out as you pull and breathe in as you lower.', load: 'Do steady reps. Use only as much leg push as you need.',
      i: { set: ['A very sturdy chair or table under the bar.'], steps: ['Push the heels into the chair as you pull.', 'Lower slowly, bending at the waist.'], cues: ['Pull with the arms', 'Heels help only a little', 'Slow lowering'] },
      a: { pos: 'The hips are flexed, the feet are on a raised support and the shoulders are depressed.', path: 'The pull travels in a slight arc as the hips extend; the assistance falls away as you straighten.', prog: 'Lower the support, move the feet toward the toes, then move to the leg-assisted and the full pull-up.' },
      mist: [['Using the legs to do most of the work', 'The back does too little.', 'Use the legs only to help.'], ['An unstable support', 'It can tip over.', 'Use a very sturdy table.']], stop: ['Pain in the shoulder, elbow or lower back.'] } });
  X('pullup', 'bw', 'Side-to-Side Pull-Up', 'sidetoside', { aka: ['Side-to-side pull-up'], t: 3, r: '3-6',
    pos: 'Hang with a pronated grip slightly wider than your shoulders. Pull yourself up toward one hand, and slide across at the top toward the other hand before you lower.',
    tip: 'Moving from side to side at the top gives you a lot of work on one arm at a time and is a good step toward the one-arm pull-up.' });
  X('pullup', 'slider', 'Sliding Side-to-Side Pull-Up', 'sidetoside slide', { aka: ['Sliding side-to-side pull-up'], t: 3, r: '3-6', tip: 'Hold a towel over the bar with one hand and the bar with the other, or use a sliding handle, so that one arm can slide out as you pull toward the other side.' });
  X('pullup', 'bw', 'One-Arm Pull-Up', 'onearm', { aka: ['One arm pull ups', 'One-Arm Pull-Up', 'One-arm pull-up'], t: 3, r: '1-3', k: 'E3 S3 W2', easier: ['Archer Pull-up'],
    ov: { own: 1,
      idea: 'A one-arm pull-up is a pull-up on a single arm. It is among the hardest bodyweight exercises there is, and it takes years of work with archer pull-ups and assisted versions.',
      steps: ['Hang from the bar with one hand, an overhand or neutral grip, and your free hand held against your body or behind your back.', 'Pull your shoulder down and start pulling yourself up with the working arm, keeping the body as still as you can.', 'Continue until your chin is above the bar, or as high as you can go.', 'Lower yourself slowly all the way to straight arm.', 'Do the same number of reps on each arm.'],
      breathe: 'Breathe out as you pull and breathe in as you lower.', load: 'Only try it after you can do archer pull-ups and assisted one-arm pull-ups. Keep the reps very few on each arm.',
      i: { set: ['One hand on the bar, the free arm against the body.'], steps: ['Pull with one arm until your chin passes the bar.', 'Lower under control.'], cues: ['Shoulder down', 'Body still', 'Control the lowering'] },
      a: { pos: 'A one-arm hang with a depressed scapula and a slight hollow body, legs together or crossed.', path: 'A small rotation of the torso toward the free side is common; keep it minimal. The elbow and biceps tendon take large loads, so progress slowly.', prog: 'Archer pull-ups, then assisted one-arm pull-ups (a towel or a band), then eccentrics, then full reps.' },
      mist: [['Jumping to the one-arm without the build-up', 'The elbow and biceps tendon can be injured.', 'Build up through archer pull-ups and eccentrics.']],
      stop: ['Pain in the elbow or the front of the shoulder.'] } });
  X('pullup', 'bw', 'Half One-Arm Pull-Up', 'onearm half', { aka: ['Half one arm pull ups', 'Half one-arm pull-up'], t: 3, r: '2-5', tip: 'Start at the midpoint (the elbow bent to 90 degrees) on one arm and pull only up to the bar, then lower back to the midpoint.' });
  X('pullup', 'sheet', 'One-Arm Towel-Assisted Pull-Up', 'onearm sheet', { aka: ['One arm towel-assisted pull ups', 'One-arm towel-assisted pull-up'], t: 3, r: '2-6', tip: 'Hold the bar with the working hand and a towel draped over the bar with the other hand. Use the towel hand only for as much help as you need, and use less over time.' });
  X('pullup', 'bw', 'One-Arm Self-Assisted Pull-Up', 'onearm assisted', { aka: ['One-arm self-assisted pull-up'], t: 3, r: '2-6', tip: 'Do a one-arm pull-up and let the other hand lightly help (for example by gripping a beam or your wrist). If you can, use a beam narrower than a rafter so that you can hold a proper grip.' });
  X('pullup', 'sheet', 'Sheet Pull-Up', 'sheet', { aka: ['Sheet pull-up'], t: 3, r: '3-8', k: 'E2 S2 W1',
    tip: 'Drape a sheet or a towel over a chin-up bar or a beam and hold the ends in each hand, with your hands wrapped around the fabric. Pull yourself up with your hands rising on either side of your head. Because the cloth is free to slide, the grip and the forearms are worked hard.' });
  X('pullup', 'sheet', 'Sheet-Assisted Pull-Up', 'sheet assisted', { aka: ['Sheet-assisted pull-up'], t: 2, r: '5-10',
    tip: 'Set up as for the sheet pull-up with the sheet a little higher than you, and keep your feet planted on the floor. Use your legs as little as you can, and rely less on them over time.' });
  X('pullup', 'kb', 'Pull-Up With a Kettlebell', 'weighted', { aka: ['Pull-up with a kettlebell', 'Kettlebell Pull-Up'], t: 3, r: '3-6', tip: 'Hold a kettlebell between your feet (or your ankles) and do the pull-up as usual. The extra load needs a very controlled lowering.' });
  X('pullup', 'bw', 'Kip-Up', 'kip', { aka: ['Kip Up', 'Kip up'], t: 2, r: '3-6', k: 'W2 L1',
    ov: { own: 1,
      idea: 'A kip-up gets you from lying on your back to standing on your feet in one quick movement, using the power of your lower body and a push from your hands. It is a skill move that takes core strength and flexible wrists, and it needs a soft surface.',
      steps: ['Lie on your back on a padded surface with your hands by your ears, palms down, fingers pointing toward your feet.', 'Pull your knees up toward your chest and roll back so that your hips rise over your head.', 'Kick your legs up and forward powerfully and push through your hands at the same moment, arching your hips up.', 'Land on your feet with your knees bent, in a crouch.', 'Stand up and reset.'],
      breathe: 'Breathe out as you kick and breathe in as you reset.', load: 'Practice a few attempts at a time on a soft surface. Practise the rolling back and the kick separately first.',
      i: { set: ['A well-padded surface and plenty of space.'], steps: ['Roll back and kick up while pushing the hands.', 'Land in a crouch on both feet.'], cues: ['Kick and push together', 'Soft landing', 'Padded surface'] },
      a: { pos: 'The hips are rolled over the shoulders with the hands set by the ears; the wrists extended.', path: 'The leg drive, the hip snap and the hand push happen together; the landing is on the feet with bent knees.', prog: 'Practise on a slope or with a spotter, then on a flat floor.' },
      mist: [['Trying it on a hard floor', 'A mis-timed attempt can injure the neck or the back.', 'Use a thick mat.'], ['Pushing with the neck', 'The neck takes the load.', 'Keep your head off the floor and push with your hands.']],
      stop: ['Pain in the neck, wrists or lower back.'] } });
  X('pullup', 'rings', 'Jump Muscle-Up', 'musclejump', { aka: ['Jump Muscle Ups', 'Jump muscle-up', 'Jumping Muscle-Up'], t: 3, r: '3-6', g: 'rings',
    tip: 'Skip the pull-up phase by jumping up and catching the rings above or in support, so that you can practise the transition (the turnover of your wrists and shoulders over the rings). Control your jump: too much slack on locked elbows is dangerous. Make sure your shoulders are ready for the stretch in the dipped position.' });
  X('pullup', 'rings', 'Muscle-Up', 'muscle', { aka: ['Muscle up', 'Ring Muscle-Up', 'Bar Muscle-Up'], t: 3, r: '1-5', k: 'E3 S3 W2', g: 'rings',
    ov: { own: 1,
      idea: 'A muscle-up takes you from hanging below a bar or rings to supporting your body above them with straight arms. It combines a very high pull-up with a dip, and takes a lot of strength and practice.',
      steps: ['Hang from the bar or rings with a false grip (the base of your palms over the bar), arms straight.', 'Pull explosively, driving your elbows back past your body, until the bar or rings are at the level of your belly button.', 'Lean forward and turn your wrists and shoulders over the bar, so that your chest is above it.', 'Press up in a dip until your arms are straight, in support.', 'Lower with control back to the hang. Start with the jump muscle-up to learn the transition.'],
      breathe: 'Breathe out as you pull and breathe in as you lower.', load: 'Build with belly-button pull-ups, dips and jump muscle-ups. Keep the reps very few at first.',
      i: { set: ['A false grip on the bar or rings; plenty of clear space under you.'], steps: ['Pull explosively until the bar is at the belly.', 'Turn over the bar and press up to straight arms.'], cues: ['Pull to the belly', 'Turn over fast', 'Press to lockout'] },
      a: { pos: 'A hollow body hang with a false grip; the pull is a powerful scapular depression and elbow drive.', path: 'The transition is the hardest part: the chest goes over the bar as the elbows swing from behind the body to in front, and the wrists rotate over the bar.', prog: 'Belly-button pull-ups, straight-bar dips, negative muscle-ups, jump muscle-ups, then full reps.' },
      mist: [['Pulling to the chest only', 'You cannot get over the bar.', 'Pull to the belly button.'], ['Arming it with the arms only', 'The shoulders and elbows take the load.', 'Use the hips and the legs for a small swing while learning.']],
      stop: ['Pain in the shoulder, elbow or wrist.'] } });

  // ---- pulldowns
  X('pulldown', 'mch', 'Reverse-Grip Lat Pulldown', 'chin', { aka: ['Reverse-Grip Lat Pull-Down', 'Reverse Grip Lat Pulldown', 'Underhand Lat Pulldown', 'Underhand Pulldown'], mc: 'latpull' });
  X('pulldown', 'mch', 'Wide-Grip Lat Pulldown', 'wide', { aka: ['Wide-Grip Pull-Down', 'Wide Grip Pulldown', 'Wide-Grip Pulldown'], mc: 'latpull' });
  X('pulldown', 'mch', 'Behind-the-Neck Pulldown', 'behindneck', { aka: ['Behind-the-Neck Pull-Down', 'Behind the Neck Pulldown'], mc: 'latpull',
    tip: 'Pulling the bar down behind your head needs a lot of shoulder mobility and puts the shoulder in a stressed position. The same back muscles work well with a pulldown to the front, so treat this as an advanced option: use a light weight and stop when the bar reaches the back of your neck.' });
  X('pullover', 'bb', 'Barbell Pullover', '', { aka: ['Barbell or Machine Pullover', 'Barbell pullover'], g: 'bench' });
  X('pullover', 'mch', 'Machine Pullover', 'machine', { aka: ['Machine pullover'], mc: 'row' });
  X('pullover', 'sheet', 'Sheet Straight-Arm Pulldown', 'straightarm sheet', { aka: ['Sheet straight-arm pulldown'], t: 2, r: '8-12', k: 'S2 E1',
    tip: 'Anchor a sheet or towel over a bar or in a door, face the anchor, hold the ends at shoulder height with straight arms, and lean back. Pull the cloth down toward your hips by moving your arms in an arc, keeping them straight.' });
  X('pullover', 'sheet', 'Sheet Pullover', 'sheet', { aka: ['Sheet pullover'], t: 2, r: '6-10', k: 'S2 E1',
    tip: 'Anchor a sheet or towel over a bar or in a door, plant your heels against the wall and grip the cloth near the ends. Let your torso swing back and under, then pull your body up and through with your arms nearly straight. It is a tough variation that takes your shoulders through a big range, so go slowly.' });
  X('facepull', 'sheet', 'Sheet Face Pull', 'sheet', { aka: ['Sheet face pull', 'Towel Face Pull'], t: 1, r: '8-15', k: 'S1',
    tip: 'Loop a sheet or towel around a pole, hold the ends and lean back with straight arms. Pull yourself toward the pole by pulling your hands apart and toward your face, with your elbows high. It is a very good way to build the muscles between and behind the shoulder blades.' });

  // ---- inverted rows
  A('invrow', 'bw', 'Feet-Elevated Inverted Row', 'feetup', { aka: ['Feet-elevated inverted row', 'Decline Inverted Row'], easier: ['Inverted Row (sturdy table or low bar)'] });
  X('invrow', 'bw', 'One-Arm Inverted Row', 'onearm', { aka: ['One-arm inverted row'], t: 2, r: '5-10', k: 'S2 E1' });
  X('invrow', 'bw', 'Side-to-Side Inverted Row', 'sidetoside', { aka: ['Side-to-side inverted row'], t: 2, r: '5-10' });
  X('invrow', 'slider', 'Sliding Side-to-Side Inverted Row', 'sidetoside slide', { aka: ['Sliding side-to-side inverted row'], t: 2, r: '5-10', tip: 'Hold a towel on a smooth surface in one hand to slide out as you row toward the other hand.' });
  X('invrow', 'sheet', 'Towel Inverted Row', 'sheet', { aka: ['Towel inverted row', 'Sheet Inverted Row'], t: 2, r: '6-12', tip: 'Loop a towel over a sturdy bar or beam, hold the two ends, lean back with straight arms and row yourself up toward the towel. The soft handles make your forearms and grip work harder.' });
  X('invrow', 'bw', 'Australian Chin-Up', 'chin', { aka: ['Australian Chin Ups', 'Australian chin-up', 'Australian Chin-Ups'], t: 2, r: '6-12', tip: 'This is an inverted row done with an underhand grip (palms facing you). The underhand grip brings your biceps and the inner part of your lats into the movement.' });

  // ---- rows
  X('row', 'kb', 'Standing Double Kettlebell Row', 'bent double', { aka: ['Standing double kettlebell row', 'Double Kettlebell Row'], t: 2 });
  X('row', 'bb', 'Wide-Grip Bent-Over Row', 'wide bent', { aka: ['Wide-Grip Bent-Over Row With Barbell', 'Wide Grip Barbell Row'], m: 'BK:mid-back', s: 'SH:rear delts,BI:biceps,~spinal erectors,~grip', tip: 'A wide overhand grip and elbows flared out to the sides put more of the work on the mid-back and the rear shoulders and less on the lats.' });
  X('row', 'cable', 'One-Arm Cable Seated Row', 'seated one', { aka: ['One-arm cable seated row', 'Single-Arm Seated Cable Row'] });
  X('row', 'db', 'Renegade Row', 'renegade', { aka: ['Dumbbell Renegade Row', 'Renegade row'], t: 2, k: 'W2 S1 L1',
    ov: { own: 1,
      idea: 'A renegade row is a row from a push-up position with a dumbbell in each hand. You row one dumbbell up while the other arm and your trunk hold you steady. It works the back and also challenges your abs and shoulders to stop you rotating.',
      steps: ['Put two hexagonal (non-rolling) dumbbells on the floor shoulder-width apart and take a push-up position with a hand on each, your feet wider than your hips.', 'Tighten your stomach and glutes so that your body is a straight line.', 'Row one dumbbell up to your ribs, keeping your elbow close to your side and your hips level.', 'Lower it under control to the floor, then row the other side.', 'Keep alternating without letting your hips twist or sway.'],
      breathe: 'Breathe out as you row and breathe in as you lower.', load: 'Use light dumbbells at first (they must not roll). Do steady rows on each side.',
      i: { set: ['Hex dumbbells under the shoulders, feet wide, a straight body.'], steps: ['Row one dumbbell to the ribs without twisting the hips.', 'Lower and switch sides.'], cues: ['Feet wide', 'Hips level', 'Elbow close'] },
      a: { pos: 'A rigid plank with a wide stance and the supporting shoulder packed.', path: 'The row happens with an anti-rotation brace: the contralateral shoulder and the obliques hold the line while the lat pulls the elbow back.', prog: 'Add a push-up between rows, or use heavier dumbbells.' },
      mist: [['Letting the hips twist open', 'The spine rotates under load.', 'Spread your feet wider and brace your stomach.'], ['Using round dumbbells', 'They can roll and hurt your wrist.', 'Use hexagonal dumbbells.']], stop: ['Pain in the wrist or the shoulder.'] } });
})(typeof window !== 'undefined' ? window : globalThis);
