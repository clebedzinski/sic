/* ============================================================================================
   SIC exercise catalog (v0.8.0) - extra exercises, PUSH: chest, shoulders, triceps, forearms, rotator cuff, push-up family and handstand work.
   A(...) = an exercise the app's library already has (program rows), X(...) = a new one.  ov { own: 1 } = the entry has its own text and does not borrow the family's.
   ============================================================================================ */
(function (root) {
  'use strict';
  var C = root.SICCAT, X = C.X, A = C.A;

  // ---- presses and flys with a bench or machine
  X('hpress', 'db', 'Dumbbell Decline Press', 'decline', { aka: ['Dumbbell decline press'], g: 'bench', m: 'CH:lower chest', r: '8-12', t: 2 });
  X('hpress', 'bb', 'Barbell Decline Press', 'decline', { aka: ['Decline Bench Press', 'Barbell decline press', 'Decline Barbell Bench Press'], g: 'bench,rack', m: 'CH:lower chest', r: '6-10' });
  X('hpress', 'mch', 'Machine Decline Press', 'decline', { aka: ['Decline Chest Press Machine'], mc: 'chestpress', m: 'CH:lower chest', r: '8-12', t: 2 });
  X('hpress', 'db', 'Variable-Grip Dumbbell Decline Press', 'decline varied', { g: 'bench', m: 'CH:lower chest', r: '8-12', t: 2 });
  X('hpress', 'db', 'Variable-Grip Dumbbell Bench Press', 'varied', { aka: ['Rotated Dumbbell Press', 'Rotating-Grip Dumbbell Bench Press'], g: 'bench', r: '8-12', t: 2 });
  X('hpress', 'bb', 'Reverse-Grip Bench Press', 'reversegrip', { aka: ['Reverse Grip Bench Press', 'Reverse-grip bench press'], g: 'bench,rack', m: 'CH:upper chest', s: 'SH:front delts,TR:triceps', r: '6-10', k: 'S2 E1 W2',
    tip: 'Hold the bar with your palms facing you, hands about shoulder-width apart, and keep your elbows tucked close to your body. The grip puts more work on the upper chest and the front of the shoulders, but it is hard on the wrists, so go lighter than usual and use a spotter.' });
  X('hpress', 'mch', 'Machine Incline Press', 'incline', { aka: ['Incline Chest Press Machine', 'Machine incline press'], mc: 'chestpress', m: 'CH:upper chest', r: '8-12', t: 2 });
  X('fly', 'db', 'Dumbbell Incline Fly', 'incline', { aka: ['Incline Dumbbell Fly', 'Dumbbell incline fly'], g: 'bench', m: 'CH:upper chest' });
  X('fly', 'db', 'Dumbbell Decline Fly', 'decline', { aka: ['Decline Dumbbell Fly', 'Dumbbell decline fly'], g: 'bench', m: 'CH:lower chest' });
  X('fly', 'db', 'Variable-Grip Dumbbell Fly', 'varied', { aka: ['Variable-grip dumbbell fly'], g: 'bench' });
  X('fly', 'cable', 'Cable Flat-Bench Fly', 'bench', { aka: ['Cable flat-bench fly', 'Cable Bench Fly'], g: 'bench' });
  X('fly', 'cable', 'Incline Cable Fly', 'incline', { aka: ['Cable Incline Fly'], g: 'bench', m: 'CH:upper chest' });
  X('fly', 'cable', 'Seated Cable Crossover', 'seated', { aka: ['Seated Crossover', 'Seated crossover'], g: 'bench', tip: 'This is the cable crossover done sitting against a back support, so you cannot lean or swing. Newer machines are built for it.' });
  X('fly', 'mch', 'One-Arm Machine Fly', 'one', { aka: ['One-arm machine fly'], mc: 'pecdeck', tip: 'Working one arm at a time lets you match both sides and stops the stronger side from taking over. Do all the reps on one arm, then switch.' });
  X('fly', 'slider', 'Sliding Fly', 'slide', { aka: ['Sliding fly'], t: 2, r: '6-12', k: 'S3 E1',
    ov: { own: 1,
      idea: 'A sliding fly is a bodyweight chest fly. You hold a push-up position with your hands on sliders (or paper plates or towels on a smooth floor) and slide your hands apart as your chest lowers, then pull them back together. It is a demanding chest exercise that needs no equipment.',
      feel: 'You should feel your chest working hard to hold you up and pull your hands back in. Your shoulders will feel stretched at the bottom.',
      steps: ['Set up in a push-up position with your hands under your shoulders, each on a slider (or a towel on a smooth floor), and your body in a straight line.', 'Slowly slide your hands apart to the sides as you lower your chest toward the floor. Keep your elbows only slightly bent.', 'Stop lowering when your chest is a few inches above the floor, or sooner if you cannot control it.', 'Squeeze your chest and pull your hands back together under your shoulders, so that your body rises again.', 'Keep your hips in line with your body and your stomach tight the whole time.'],
      breathe: 'Breathe in as you slide apart and breathe out as you pull back in.',
      load: 'Start on your knees, which is the short-lever version, and slide out only as far as you can control. Go to your toes later. Do slow reps.',
      i: { set: ['Hands on sliders under your shoulders, a straight body, a firm floor to slide on.'], steps: ['Slide the hands out in a wide arc while lowering the chest.', 'Pull the hands back in with the chest, not with the arms bending.'], cues: ['Body straight', 'Slide slowly', 'Pull with the chest', 'Short range first'] },
      a: { pos: 'A rigid plank with the ribs down and the scapulae protracted at the top.', path: 'Horizontal adduction of the shoulders against a long lever: the range is set by how far the hands slide. The pecs work at long muscle length at the bottom, so progress the range slowly.', notes: ['The knee version shortens the lever; use it to build the range.'], prog: 'Slide further, then move from the knees to the toes, then slow the lowering.' },
      mist: [['Sliding out farther than you can pull back', 'The arms and shoulder joints take a sudden stretch.', 'Stop the slide where you can still control the return.'], ['Letting the hips sag or pike', 'The trunk stops holding the line and the lower back takes strain.', 'Keep a straight body and tuck the ribs down.']],
      stop: ['A pinch or sharp pain at the front of the shoulder.', 'A pull in the chest muscle near the armpit.'] } });
  X('fly', 'slider', 'Short-Lever Sliding Fly', 'slide knees', { aka: ['Short-lever sliding fly'], t: 2, r: '6-12', k: 'S2 E1', tip: 'This is the knee version of the sliding fly: with your knees on the floor the lever is shorter, which makes it easier to control.' });
  X('dip', 'mch', 'Machine Dip', 'machine', { aka: ['Machine dip', 'Seated Dip Machine'], mc: 'tricep', t: 2, tip: 'Adjust the seat so that your hands are about level with the lower part of your chest at the start. Lean slightly forward to work the chest more, or sit upright to focus on the triceps.' });

  // ---- push-ups from easy to very hard
  A('dip', 'vest', 'Weighted Dip', 'weighted', { aka: ['Weighted dip', 'Weighted Dips'] });
  A('pushup', 'bw', 'Wall Push-up', 'wallpush', { aka: ['Wall Push-Up', 'Wall Pushup', 'Wall push-up'] });
  A('pushup', 'bw', 'Incline Push-up', 'inclinepush', { aka: ['Incline Push-Up', 'Torso-elevated push-up', 'Torso-Elevated Push-Up', 'Hands-elevated push-up'], easier: ['Wall Push-up'], harder: ['Push-up'] });
  A('pushup', 'bw', 'Knee Push-up', 'knees', { aka: ['Knee Push-Up', 'Short-lever push-up', 'Short-Lever Push-Up', 'Kneeling Push-Up', 'Modified Push-Up'], harder: ['Push-up'] });
  X('pushup', 'bw', 'Wide Push-Up', 'wide', { aka: ['Wide-width push-up', 'Wide-Width Push-Up', 'Wide-Grip Push-Up'], r: '8-15', m: 'CH:chest' });
  X('pushup', 'bw', 'Narrow Push-Up', 'close', { aka: ['Narrow push-up', 'Close-Grip Push-Up', 'Close Push-Up'], r: '8-15', m: 'TR:triceps', s: 'CH:chest,SH:front delts,~abs' });
  X('pushup', 'bw', 'Short-Lever Narrow Push-Up', 'close knees', { aka: ['Short-lever narrow push-up', 'Knee Close-Grip Push-Up'], r: '8-15', m: 'TR:triceps', s: 'CH:chest,SH:front delts' });
  X('pushup', 'ball', 'Push-Up on Physioball', 'unstable', { aka: ['Push-up on physioball', 'Stability Ball Push-Up', 'Push-Up on Stability Ball'], t: 2, r: '6-12', k: 'S2 W2',
    tip: 'Put your hands on a stability ball (or your feet on it for a harder version) and keep your body in one straight line. The ball wobbles, so your trunk and shoulders work to keep you steady; use a smaller range at first.' });
  A('pushup', 'bw', 'Archer Push-up', 'archer', { aka: ['Archer Push-Up', 'Archer pushup'], easier: ['Wide Push-Up'] });
  A('pushup', 'bw', 'Pseudo Planche Push-up', 'pseudo', { aka: ['Pseudo Planche Push-Up', 'Pseudo planche push-up', 'Planche Lean Push-Up'] });
  X('pushup', 'bw', 'One-Arm Push-Up', 'onearm', { aka: ['One-arm push-up', 'One Arm Push-Up'], t: 3, r: '1-5', k: 'S3 W3 E2', easier: ['Archer Push-up'],
    ov: { own: 1,
      idea: 'A one-arm push-up is a push-up on a single hand. It is one of the hardest bodyweight chest exercises, and it also tests how well your trunk resists twisting.',
      feel: 'You should feel your chest, shoulder and triceps on the working side, and your abs and hips working to stop you rotating.',
      steps: ['Take a wider-than-normal stance with your feet. Put one hand on the floor under your shoulder and hold the other hand against your hip (or behind your back).', 'Tighten your stomach and glutes and keep your body in a straight line.', 'Lower your body slowly, keeping the working elbow tucked close to your ribs, until your chest is a fist from the floor.', 'Push the floor away until your arm is straight, without letting your hips twist.', 'Do all the reps on one side, then switch.'],
      breathe: 'Breathe in as you go down and breathe out as you push up.',
      load: 'Work up to this through archer push-ups and slow lowering reps. Keep the reps few on each side, with full rests.',
      i: { set: ['Feet wide, one hand under the shoulder, the other on the hip, a straight body.'], steps: ['Lower slowly with the elbow close to the ribs.', 'Push up without letting the hips twist.'], cues: ['Wide feet', 'Elbow close', 'Do not twist'] },
      a: { pos: 'A wide base lets the pelvis stay square; the working hand sits under the shoulder and slightly toward the midline.', path: 'The elbow tracks about 45 degrees from the trunk; anti-rotation control through the abs and glutes decides how clean the rep is.', prog: 'Self-assisted version first (a hand lightly on a raised surface or a band), then lower the assist.' },
      mist: [['Twisting the hips toward the free arm', 'The rep stops being a push-up and strains the spine.', 'Widen the feet and brace your trunk.'], ['Going straight to the hardest version', 'The shoulder and elbow take a load they are not ready for.', 'Build up with archer push-ups and slow lowering.']],
      stop: ['Pain in the elbow or the front of the shoulder.'] } });
  X('pushup', 'bw', 'Self-Assisted One-Arm Push-Up', 'onearm assisted', { aka: ['Self-assisted one-arm push-up'], t: 2, r: '3-8', tip: 'Put your free hand lightly on a raised surface or a towel and use it only for as much help as you need. Take away help over weeks.' });
  X('pushup', 'bw', 'Superman Push-Up', 'superman push', { aka: ['Superman Push Up', 'Superman push-up'], t: 3, r: '1-5', m: 'BK:lats', s: 'CH:chest,AB:abs,~hip flexors', k: 'S3 W3 L1',
    ov: { own: 1,
      idea: 'A Superman push-up starts lying on your stomach with your arms stretched out in front of you. You press your hands and toes into the floor and lift your whole body off the ground. It is very hard and works the back and trunk more than a normal push-up does.',
      feel: 'You should feel your lats and the whole front of your trunk working to keep your body straight and off the floor.',
      steps: ['Lie face down with your arms stretched out in front of your head, hands about shoulder-width apart, and your legs straight.', 'Tuck your toes under and press your palms into the floor.', 'Squeeze your glutes and stomach and push through your hands, lifting your whole body off the floor in one straight line.', 'Pause for a moment, then lower yourself slowly back to the floor.', 'Stay straight: do not let your hips pike up or sag.'],
      breathe: 'Breathe out as you push and breathe in as you lower.',
      load: 'This takes a lot of strength. Keep the reps very few at first; build up with long-lever planks and the normal push-up.',
      i: { set: ['Face down, arms stretched overhead at shoulder width, toes tucked.'], steps: ['Push the floor away until the body is off the ground.', 'Lower slowly in one line.'], cues: ['Straight line', 'Squeeze the glutes', 'Slow lowering'] },
      a: { pos: 'A long-lever horizontal body with hands beyond the head: the shoulders are flexed overhead and the lats drive the arms back toward the body.', path: 'The pressing motion is shoulder extension against the floor, so the lats and the pecs work together with the abs holding the line.', prog: 'Start with short holds and knee-supported versions before lifting the full body.' },
      mist: [['Piking the hips up', 'It shortens the lever and the rep is no longer the exercise.', 'Keep a straight line from head to heels.'], ['Rushing the lowering', 'The shoulders and wrists take a sudden load.', 'Lower slowly.']], stop: ['Pain in the shoulder or wrist.'] } });
  X('pushup', 'bw', 'One-Handed Superman Push-Up', 'superman push onearm', { aka: ['One Handed Superman Push Up'], t: 3, r: '1-3', tip: 'This is the Superman push-up on one hand. It is a very advanced skill: only attempt it after you can do the two-handed version for several clean reps.' });
  X('pushup', 'bw', 'Side-to-Side Push-Up', 'sidetoside', { aka: ['Side-to-side push-up'], t: 2, r: '6-12', k: 'S2 W2',
    ov: { own: 1,
      idea: 'A side-to-side push-up shifts your weight to one arm at a time. As you lower, you lean toward one side, so that arm takes most of the load (about two thirds), and then you push back up and lean to the other side.',
      steps: ['Start in a normal push-up position with your feet close together and your hands under your shoulders.', 'As you lower, lean toward one side so that the arm on that side takes most of the weight and the other arm stays light.', 'Push up to straight arms, centred again.', 'Lower again leaning toward the other side, and keep alternating.', 'Keep your body in one straight line and do not let your hips twist.'],
      breathe: 'Breathe in on the way down and breathe out on the way up.', load: 'Do steady reps, alternating sides. It is a good step toward the one-arm push-up.',
      i: { set: ['A normal push-up position, feet together.'], steps: ['Lower while leaning toward one side.', 'Push up, then lower toward the other side.'], cues: ['Lean, do not twist', 'Straight body', 'Alternate'] },
      a: { pos: 'A standard push-up plank; the shift of the shoulders over one hand is a lateral translation, not a rotation.', path: 'The loaded side takes roughly two thirds of the load, which makes the trunk resist lateral and rotational movement.', prog: 'Move to the sliding version, then to the archer, then to the one-arm push-up.' },
      mist: [['Twisting the trunk instead of shifting', 'The spine rotates under load.', 'Keep the hips square and shift the whole body sideways.']], stop: ['Pain in the shoulder or wrist.'] } });
  X('pushup', 'slider', 'Sliding Side-to-Side Push-Up', 'sidetoside slide', { aka: ['Sliding side-to-side push-up'], t: 3, r: '4-8', k: 'S3 W2', tip: 'Put one hand on a slider (a paper plate or a towel on a smooth floor). As you lower on one arm, slide the other hand out to the side, then pull it back in. It is a very demanding shoulder and trunk exercise, so keep the slide short at first.' });
  X('pushup', 'bw', 'Hindu Push-Up', 'hindu', { aka: ['Hindu push-up', 'Hindu Pushup'], t: 2, r: '6-12', k: 'S2 W2 L1',
    ov: { own: 1,
      idea: 'A Hindu push-up is a flowing push-up that starts with your hips high, then swoops your chest forward and down along the floor and up into a back bend, before you push your hips back up. It works the shoulders, chest and triceps and moves your spine through a gentle arch.',
      steps: ['Start with your hands a little wider than your shoulders, your feet wide, and your hips high in the air (a downward-dog shape). Bend your knees if your hamstrings are tight.', 'Bend your elbows and swoop your chest forward, skimming it close to the floor, until your torso is nearly parallel to the floor.', 'Continue pushing through your hands and lift your chest up and forward into a gentle arch, squeezing your glutes at the top.', 'Reverse the movement: push your hips back up and return to the start.', 'Let the movement glide: think of your body sliding along a curve rather than your arms fighting a position.'],
      breathe: 'Breathe in as you swoop down and forward, and breathe out as you press up.', load: 'Do slow reps. Keep the arch small if your lower back complains.',
      i: { set: ['Hips high, hands wide, feet wide, knees soft.'], steps: ['Sweep the chest forward close to the floor.', 'Lift the chest into a small arch, squeeze the glutes.', 'Push the hips back up to start.'], cues: ['Hips high', 'Glide', 'Squeeze the glutes at the top'] },
      a: { pos: 'A pike position with the hands slightly wider than the shoulders and the hips at 45 degrees or higher.', path: 'The shoulder moves from flexion through extension of the trunk; the lumbar spine extends at the top, so the glutes should be on to limit the range.', prog: 'Start with the knees bent and shorten the arch; later slow the whole cycle.' },
      mist: [['Arching the lower back too far at the top', 'The lumbar spine takes the range the shoulders should.', 'Squeeze your glutes and keep the arch small.']], stop: ['Pain in the lower back or the wrists.'] } });
  X('hspu', 'bw', 'Push-Back', 'pushback', { aka: ['Push-back', 'Pushback'], t: 2, r: '6-12', k: 'S2 W2',
    ov: { own: 1,
      idea: 'A push-back sits between a push-up and a pike push-up. You bend over with your hips high, lower your head between your arms, and then push yourself back toward your feet, as if you were pushing yourself away from the floor into a handstand. It works the shoulders more than a regular push-up.',
      steps: ['Stand with your feet wider than your hips and bend forward to a push-up position with your hands on the floor, but keep your hips high.', 'Bend your elbows to lower your head toward the floor between your hands.', 'Push the floor away and drive your body up and back, so that your hips travel toward your feet and your arms end up pointing straight overhead and in line with your torso.', 'Return slowly along the same path: the lowering should be the exact reverse of the lifting.', 'Look down at the floor and keep your neck relaxed.'],
      breathe: 'Breathe in as you lower and breathe out as you push back.', load: 'Do steady reps. Move your feet closer to your hands to make it harder.',
      i: { set: ['Feet wide, hips high, hands about shoulder-width.'], steps: ['Lower the head between the hands.', 'Push up and back so the hips travel toward the feet.'], cues: ['Hips high', 'Look down', 'Push back'] },
      a: { pos: 'A pike position with the line of force pointing up and back, in the direction of a handstand push-up.', path: 'Pushing the body backward moves load from the chest to the shoulders; the bar path (the head) draws a curve forward and down, then up and back.', prog: 'Narrow your feet, raise them on a box, or move to the pike push-up.' },
      mist: [['Letting the hips drop', 'It turns into a regular push-up.', 'Keep your hips high throughout.'], ['Craning your neck up', 'The neck is strained.', 'Look down at the floor.']], stop: ['Pain in the shoulder, neck or wrists.'] } });
  A('vpress', 'bw', 'Feet-Elevated Pike Push-up', 'pike feetup', { aka: ['Feet-elevated pike push-up', 'Deficit pike push-up', 'Deficit Pike Push-Up'] });
  X('hspu', 'ball', 'Stability Ball Pike', 'unstable', { aka: ['Stability ball pike', 'Stability Ball Pike Push-Up'], t: 2, r: '6-12', k: 'S2 W2', tip: 'Put your shins or the tops of your feet on a stability ball, hold a push-up position, and roll the ball in by lifting your hips high into a pike (an upside-down V), then roll it back out.' });
  A('vpress', 'bw', 'Wall Handstand Push-up', 'handstand', { aka: ['Wall Handstand Push-Up', 'Handstand Push Ups', 'Handstand Push-Up', 'Handstand push-up'], easier: ['Feet-Elevated Pike Push-up'],
    ov: { own: 1,
      idea: 'A wall handstand push-up is a push-up while you are upside down against a wall. It is one of the strongest shoulder exercises you can do with just your body. Work up to it with pike push-ups.',
      feel: 'You should feel your shoulders and triceps working hard, and your trunk holding you straight.',
      steps: ['Face away from a wall, put your hands on the floor shoulder-width apart about a hand-length from the wall, and kick up (or walk your feet up the wall) until your heels, hips and shoulders are in a line.', 'Keep your stomach tight and your feet lightly against the wall.', 'Bend your elbows to lower your head slowly toward the floor, lightly touching it (use a folded towel).', 'Press up through your hands until your arms are straight.', 'Come down safely by walking your feet down the wall, not by dropping.'],
      breathe: 'Breathe in as you lower and breathe out as you push.', load: 'Keep the reps few. Build up with feet-elevated pike push-ups first, and have a clear space.',
      i: { set: ['A clear floor and a bare wall, a folded towel under the head, hands a hand-length from the wall.'], steps: ['Kick up or walk up the wall into a straight line.', 'Lower the head to the towel, press up.'], cues: ['Straight line', 'Stomach tight', 'Control the way down'] },
      a: { pos: 'A stacked handstand line with the hands slightly wider than the shoulders and the ribs tucked.', path: 'The bar path (the head) travels in a slight curve so that the hands end up around the middle of the head at the bottom; do not flare the elbows wide.', prog: 'Pike push-ups, then feet-elevated pike push-ups, then wall handstand push-ups with a small range, then deeper (with parallettes).' },
      mist: [['Arching the lower back against the wall', 'The spine takes the load and the line is lost.', 'Squeeze the glutes and tuck the ribs.'], ['Dropping onto the head on the way down', 'The neck takes the impact.', 'Lower slowly and use a folded towel.']], stop: ['Pain in the neck, shoulder or wrist, or dizziness.'] } });
  A('vpress', 'bw', 'Wall Handstand Hold', 'handstand hold', { aka: ['Handstands', 'Handstand', 'Wall Handstand', 'Handstand Hold'],
    ov: { own: 1,
      idea: 'A wall handstand hold is balancing upside down on your hands against a wall. It builds shoulder strength and teaches you the straight body line that every harder handstand skill needs.',
      steps: ['Face away from a wall and put your hands on the floor shoulder-width apart, about a hand-length from the wall.', 'Walk or kick your feet up until your heels rest lightly on the wall and your body forms a straight line from wrists to heels.', 'Push the floor away through your hands so your shoulders stay open and high, and squeeze your stomach and glutes.', 'Hold for the time on your plan, breathing steadily.', 'Come down by walking your feet down the wall in a controlled way.'],
      breathe: 'Breathe steadily; do not hold your breath.', load: 'Start with a short hold and add time as it gets easy.',
      i: { set: ['Bare wall, a clear floor, hands a hand-length from the wall.'], steps: ['Walk the feet up the wall to a straight line.', 'Push the floor away and squeeze the stomach and glutes.', 'Walk down in a controlled way.'], cues: ['Push the floor away', 'Straight line', 'Ribs tucked'] },
      a: { pos: 'A stacked line: wrists under shoulders, hips over shoulders, ribs tucked, neutral head.', path: 'Active shoulders in full elevation; shift weight into the fingertips and heel of the hand to control the balance.', prog: 'Reduce the wall contact, then move toward a free handstand.' },
      mist: [['Banana back', 'The lower back is arched and the line is lost.', 'Tuck the ribs and squeeze the glutes.'], ['Sinking into the shoulders', 'The shoulders lose their strength.', 'Keep pushing the floor away.']], stop: ['Pain in the wrist, neck or shoulder, or lightheadedness.'] } });
  A('special', 'bw', 'Frog Stand', 'frogstand', { aka: ['Frog stand', 'Crow Pose', 'Crow Stand'], motion: 'frogstand',
    ov: { own: 1,
      idea: 'A frog stand balances your body on your hands with your knees resting on the backs of your upper arms. It is the first step toward the handstand and the planche, and it builds wrist and shoulder strength and balance.',
      steps: ['Squat down with your feet wide apart and your knees pointing out. Put your hands on the floor in front of you, shoulder-width apart, with your fingers spread.', 'Bend your elbows and rest your knees on the backs of your upper arms.', 'Lean forward until your weight is over your hands and one foot, and then the other, lifts off the floor.', 'Hold for the time on your plan, looking at a spot on the floor ahead of you.', 'Come down gently.'],
      breathe: 'Breathe steadily.', load: 'Start with a short hold with a cushion in front of your head. Build up gradually.',
      i: { set: ['A soft mat or cushion in front of your head.'], steps: ['Rest the knees on the backs of the upper arms.', 'Lean forward until the feet lift.', 'Hold and breathe.'], cues: ['Knees on the arms', 'Lean forward', 'Look ahead'] },
      a: { pos: 'The hips are lifted above the shoulders with the elbows bent to about 90 degrees and the knees high on the triceps.', path: 'The centre of mass is shifted over the hands by leaning the shoulders forward past the wrists.', prog: 'Straighten the arms a little at a time, then extend one or both legs.' },
      mist: [['Leaning forward too far', 'You fall onto your face.', 'Use a cushion and lean in small steps.']], stop: ['Pain in the wrists.'] } });
  A('special', 'bw', 'Tuck Planche Hold', 'planche', { aka: ['Tuck planche hold', 'Tuck Planche', 'Planche', 'Planche Hold'], motion: 'planche',
    ov: { own: 1,
      idea: 'A tuck planche holds your body off the floor on straight arms with your knees tucked in toward your chest. It is a very demanding shoulder, chest and trunk skill. Build it up slowly: the wrists and elbows need time to get used to it.',
      steps: ['Squat with your hands on the floor beside your hips, fingers pointing forward (or slightly out), arms straight.', 'Lean your shoulders far forward over your hands and round your upper back slightly so that your shoulder blades are pushed apart.', 'Shift your weight forward until your feet lift off the floor, keeping your knees tucked in close to your chest.', 'Raise your hips to the same height as your shoulders and hold.', 'Lower your feet to the floor with control.'],
      breathe: 'Breathe steadily; hold only as long as you can keep your form.', load: 'Start with a short hold. Build with frog stands and planche leans.',
      i: { set: ['A soft floor, hands beside the hips, arms straight.'], steps: ['Lean far forward and round the upper back.', 'Lift the feet and tuck the knees.', 'Hold, then lower.'], cues: ['Lean forward', 'Round the upper back', 'Arms straight'] },
      a: { pos: 'The shoulders move well past the wrists, the scapulae are protracted, the pelvis is posteriorly tilted and the knees are tucked tightly.', path: 'An isometric hold: the front delts and serratus are loaded at a long lever, and the straight-arm biceps tendon and the wrists take a lot of load.', prog: 'Planche leans, tuck planche, advanced tuck planche, straddle planche.' },
      mist: [['Bending the elbows', 'It changes the exercise and shortens the lever.', 'Keep your arms straight.'], ['Skipping the lean progression', 'The wrists and biceps tendon get overloaded.', 'Build up gradually with leans and frog stands.']], stop: ['Pain in the wrists, elbows or the front of the shoulder.'] } });

  // ---- shoulders
  X('vpress', 'bb', 'Behind-the-Neck Press', 'behindneck', { aka: ['Behind-the-neck press', 'Behind the Neck Press'], t: 2, r: '8-12', k: 'S3 N1 W1',
    tip: 'This version puts the shoulder in a lot of outward rotation, and it needs good shoulder mobility. The risk of shoulder injury is higher with the bar behind your head, so most people are better off with a front press. If you do it, use light weight, lower the bar only to about ear level, and move slowly.' });
  X('vpress', 'db', 'Variable-Grip Dumbbell Press', 'varied', { aka: ['Variable-grip dumbbell press'], t: 2 });
  X('latraise', 'db', 'Incline Side Raise', 'inclinebench', { aka: ['Incline side raise', 'Incline Dumbbell Side Raise', 'Lying Dumbbell Lateral Raise'], g: 'bench', m: 'SH:side delts',
    tip: 'Lie on your side or chest-down on an incline bench so that your torso is supported, and raise the dumbbell out to the side. The bench takes away the swing.' });
  X('latraise', 'db', 'One-Arm Dumbbell Lateral Raise', 'one', { aka: ['One-arm dumbbell lateral raise', 'Single-Arm Dumbbell Lateral Raise'] });
  X('latraise', 'mch', 'Machine Lateral Raise', 'machine', { aka: ['Machine lateral raise', 'Lateral Raise Machine'], mc: 'shoulderpress', t: 1 });
  X('latraise', 'mch', 'One-Arm Machine Lateral Raise', 'machine one', { aka: ['One-arm machine lateral raise'], mc: 'shoulderpress', t: 1 });
  X('frontraise', 'bb', 'Barbell Front Raise', '', { aka: ['Barbell front raise'], tip: 'Hold the bar with an overhand grip a little wider than your hips and lift it straight up to about eye level, keeping your elbows slightly bent.' });
  X('frontraise', 'db', 'Dumbbell Front Raise', '', { aka: ['Dumbbell front raise', 'Front Raise', 'Front raise'] });
  X('frontraise', 'db', 'Single Dumbbell Front Raise', 'one', { aka: ['Single dumbbell front raise'] });
  X('frontraise', 'db', 'Variable-Grip Dumbbell Front Raise', 'varied', { aka: ['Variable-grip dumbbell front raise'] });
  X('frontraise', 'cable', 'Cable Front Raise', '', { aka: ['Cable front raise'] });
  X('rearfly', 'cable', 'Cable Bent-Over Raise', 'bent', { aka: ['Cable bent-over raise', 'Cable Rear Delt Raise'] });
  X('rearfly', 'cable', 'One-Arm Cable Bent-Over Raise', 'bent one', { aka: ['One-arm cable bent-over raise'] });
  X('rearfly', 'db', 'Dumbbell Seated Bent-Over Raise', 'bent', { aka: ['Dumbbell seated bent-over raise', 'Seated Bent-Over Rear Delt Raise'], g: 'bench' });
  X('rearfly', 'db', 'Head-Supported Dumbbell Raise', 'bent supported', { aka: ['Head-supported dumbbell raise', 'Head-Supported Rear Delt Raise'], g: 'bench', tip: 'Stand behind an incline bench and bend forward until your forehead rests on the top of the backrest, with your torso nearly parallel to the floor. Supporting your head keeps your spine still and stops you from swinging the weights up.' });
  X('rearfly', 'mch', 'One-Arm Machine Rear Deltoid Fly', 'one', { aka: ['One-arm machine rear deltoid fly'], mc: 'pecdeck' });
  X('rearfly', 'cable', 'Cable Reverse Crossover', 'revcross', { aka: ['Cable reverse crossover', 'Reverse Cable Crossover'], m: 'SH:rear delts', tip: 'Set both pulleys high, take the opposite handles in each hand, cross your arms in front of you, and sweep your arms out and back until they are in line with your shoulders.' });
  X('rearfly', 'cable', 'Supported Cable Reverse Crossover', 'revcross supported', { aka: ['Supported cable reverse crossover'], g: 'bench', tip: 'Lean your chest against an incline bench so that your trunk cannot swing, and do the reverse crossover from there.' });
  X('rearfly', 'sheet', 'Sheet Rear Delt Raise', 'sheet', { aka: ['Sheet rear delt raise', 'Towel Rear Delt Raise'], t: 1, r: '10-15', k: 'S2',
    tip: 'Anchor a sheet or a towel around a post or door handle, hold the ends, lean back until your arms are straight, and then pull your hands apart and back with your elbows high, as in a rear-delt raise. Your body weight is the resistance, so step your feet closer to the anchor to make it harder.' });
  X('upright', 'cable', 'Cable Upright Row', '', { aka: ['Cable upright row'], tip: 'Use a straight bar or a rope on a low pulley and lift your hands to about chest height, leading with your elbows. Stop when your elbows reach shoulder height to protect your shoulders.' });
  X('upright', 'mch', 'Machine Upright Row', 'machine', { aka: ['Machine upright row'], mc: 'shoulderpress', t: 1 });
  X('shrug', 'mch', 'Machine Shrug', 'machine', { aka: ['Machine shrug'], mc: 'row' });
  X('shrug', 'bw', 'Scapular Shrug', 'scap', { aka: ['Scapular shrug', 'Scapular Shrugs', 'Scap Shrug'], t: 1, r: '10-15', k: 'S1',
    ov: { own: 1,
      idea: 'A scapular shrug moves only your shoulder blades. You hang from a bar (or hold a push-up position) with straight arms and lift or lower your body a few inches by moving the shoulder blades, without bending your elbows. It teaches you to control the shoulder blades before you pull or push.',
      steps: ['Hang from a pull-up bar with straight arms and a grip a little wider than your shoulders.', 'Let your shoulders rise toward your ears so that you sag a little in the shoulder joint.', 'Pull your shoulder blades down and back to lift your body a few centimetres, with your arms staying straight.', 'Pause for a moment, then relax back to the starting position under control.', 'Repeat for the reps on your plan.'],
      breathe: 'Breathe out as you pull down and breathe in as you return.', load: 'Do slow reps. If you cannot hang, do it from a push-up position, pressing your shoulder blades apart and then together.',
      i: { set: ['Straight arms hanging from a bar, a grip just wider than the shoulders.'], steps: ['Pull the shoulder blades down and back with the arms straight.', 'Pause and lower slowly.'], cues: ['Arms stay straight', 'Shoulders down and back', 'Slow'] }, a: { pos: 'A passive hang with the scapulae elevated, then an active hang with the scapulae depressed.', path: 'Scapular depression and retraction with no elbow flexion.', prog: 'Move on to the pull-up and the Australian row.' },
      mist: [['Bending the elbows', 'It turns into a small pull-up.', 'Keep your arms straight.']], stop: ['Pain in the shoulder.'] } });
  X('shrug', 'bw', 'Corner Scapular Shrug', 'scap corner', { aka: ['Corner scapular shrug'], t: 1, r: '10-15', tip: 'Stand facing the corner of two walls about an arm-length away with your hands on the walls and your arms straight, and squeeze your shoulder blades together and then apart without bending your elbows.' });
  X('shrug', 'bw', 'Rear Shrug', 'rear', { aka: ['Rear shrug'], t: 1, r: '10-15', m: 'BK:upper traps', tip: 'Stand with your back to a bench or a rail, holding it behind you with straight arms, and lift your shoulders up toward your ears and then lower them under control.' });
  X('shrug', 'bw', 'Retracting Shrug', 'retract', { aka: ['Retracting shrug'], t: 1, r: '10-15', m: 'BK:mid-back', tip: 'Stand tall with your arms hanging and pull your shoulder blades back and together, hold for a second and release. Keep your arms relaxed: this is a movement of the shoulder blades only.' });
  X('sidebend', 'cable', 'Cable Side Bend', '', { aka: ['Cable side bend'] });
  X('sidebend', 'db', 'Dumbbell Side Bend', '', { aka: ['Dumbbell side bend', 'Side Bend', 'Dumbbell Side Bends'] });

  // ---- triceps
  X('triext', 'bb', 'EZ-Bar Triceps Press', 'ez lying', { aka: ['EZ-bar triceps press', 'EZ Bar Triceps Press'], g: 'bench' });
  X('triext', 'bb', 'Barbell Seated Triceps Press', 'overhead seated', { aka: ['Barbell seated triceps press', 'Seated Barbell Triceps Extension'], g: 'bench' });
  X('triext', 'db', 'Dumbbell Seated Triceps Press', 'overhead seated', { aka: ['Dumbbell seated triceps press', 'Seated Dumbbell Triceps Extension'], g: 'bench' });
  X('triext', 'db', 'One-Arm Seated Triceps Press', 'overhead seated one', { aka: ['One-arm seated triceps press'], g: 'bench' });
  X('triext', 'bb', 'Reverse-Grip Lying Triceps Extension', 'lying reversegrip', { aka: ['Reverse Grip Lying Triceps Extension', 'Reverse-grip lying triceps extension'], g: 'bench' });
  X('triext', 'bw', 'Table Triceps Extension', 'table', { aka: ['Table triceps extension', 'Bodyweight Triceps Extension'], g: 'box', t: 2, r: '8-15', k: 'E2 W2',
    ov: { own: 1,
      idea: 'A table triceps extension (a bodyweight skull crusher) has you lean onto a sturdy table, bar or counter with your hands on its edge, bend your elbows to lower your head toward it, then straighten your arms again. It is a very good bodyweight triceps exercise.',
      feel: 'You should feel your triceps working through the whole movement.',
      steps: ['Stand facing a sturdy table or bar with your hands on its edge, a little narrower than your shoulders, and walk your feet back until your body is at a slant.', 'Keep your body straight and bend your elbows, letting your forehead lower toward the table edge between your hands.', 'Keep your upper arms still and only bend at the elbows.', 'Press back up by straightening your arms.', 'Make it harder by moving your feet further back or using a lower surface.'],
      breathe: 'Breathe in as you lower and breathe out as you press.', load: 'Do slow reps. Check that the table is solid and cannot slide away.',
      i: { set: ['A heavy, stable table or a fixed bar, hands narrower than the shoulders, the body straight.'], steps: ['Bend the elbows to bring your head toward the edge.', 'Press up until your arms are straight.'], cues: ['Elbows bend, shoulders stay', 'Straight body', 'Solid support'] },
      a: { pos: 'The body is a straight slant from heels to head, elbows pointing forward and not flaring.', path: 'A triceps extension with the upper arm fixed relative to the trunk; the range is set by the body angle.', prog: 'Move the feet back or lower the surface; later use rings or a low bar.' },
      mist: [['Using a wobbly table', 'It can slide and drop you.', 'Use a heavy table or a fixed bar.'], ['Letting the elbows flare', 'The shoulder takes load.', 'Keep your elbows pointing forward.']], stop: ['Pain in the elbow joint.'] } });
  X('triext', 'bw', 'Short-Lever Table Triceps Extension', 'table short', { aka: ['Short-lever table triceps extension'], g: 'box', t: 1, r: '8-15', tip: 'This is the easy version: stand closer to the table (a steeper body angle), which makes the exercise lighter. Walk your feet back as you get stronger.' });
  X('triext', 'sheet', 'Sheet Triceps Extension', 'table sheet', { aka: ['Sheet triceps extension', 'Towel Triceps Extension'], t: 2, r: '8-15', tip: 'Anchor a sheet or a towel to a post at about waist height, hold both ends, lean forward on straight arms and do the triceps extension by bending your elbows to lower your head between your hands.' });
  X('pushdown', 'cable', 'Short-Bar Pushdown', '', { aka: ['Short-Bar Attachment', 'Straight-Bar Pushdown', 'Short-bar pushdown'] });
  X('pushdown', 'cable', 'One-Arm Pushdown', 'one', { aka: ['One-Arm Push-Down', 'One-arm push-down', 'One-Arm Cable Pushdown'] });
  X('pushdown', 'cable', 'Reverse-Grip Pushdown', 'reversegrip', { aka: ['Reverse-Grip Push-Down', 'Reverse-grip push-down', 'Reverse-Grip Triceps Pushdown'] });
  X('pushdown', 'mch', 'Machine Reverse Pushdown', 'reversegrip machine', { aka: ['Machine Reverse Push-Down'], mc: 'tricep' });
  X('kickback', 'db', 'Double-Arm Dumbbell Kickback', 'bent', { aka: ['Double-arm dumbbell kickback', 'Two-Arm Dumbbell Kickback'] });
  X('kickback', 'db', 'Single-Arm Dumbbell Kickback With Bench', 'bent one', { aka: ['Single-arm dumbbell kickback with bench', 'Bench-Supported Dumbbell Kickback'], g: 'bench' });
  X('kickback', 'cable', 'Cable Triceps Kickback', '', { aka: ['Cable Kickback', 'Cable kickback'] });

  // ---- forearms and wrists
  X('wrist', 'bb', 'Barbell Wrist Curl', 'wristcurl', { aka: ['Wrist Curl', 'Wrist Curls', 'Wrist curl', 'Barbell wrist curl'], g: 'bench' });
  X('wrist', 'bb', 'Reverse Wrist Curl', 'wristext', { aka: ['Reverse wrist curl', 'Wrist Extension', 'Barbell Reverse Wrist Curl', 'Wrist Curl and Reverse Wrist Curl'], g: 'bench' });
  X('wrist', 'db', 'Dumbbell Wrist Curl', 'wristcurl', { aka: ['Dumbbell wrist curl', 'Seated Dumbbell Wrist Curl'], g: 'bench' });
  X('wrist', 'db', 'Dumbbell Reverse Wrist Curl', 'wristext', { aka: ['Dumbbell reverse wrist curl'], g: 'bench' });
  X('wrist', 'bb', 'Preacher Bench Wrist Curl', 'wristcurl preacher', { aka: ['Preacher bench wrist curl'], g: 'bench' });
  X('wrist', 'bb', 'Preacher Bench Reverse Wrist Curl', 'wristext preacher', { aka: ['Preacher bench reverse wrist curl'], g: 'bench' });
  X('wrist', 'bb', 'Barbell Standing Rear Wrist Curl', 'wristcurl behind', { aka: ['Barbell standing rear wrist curl', 'Behind-the-Back Wrist Curl'], tip: 'Stand and hold the bar behind your thighs with your palms facing back, and curl the bar up by closing your fingers and bending your wrists, then lower it slowly.' });
  X('wrist', 'wrist', 'Wrist Roller', 'roller', { aka: ['Wrist roller', 'Forearm Roller'], t: 1, r: '2-4', k: 'W2 S1',
    ov: { own: 1,
      idea: 'A wrist roller is a short bar with a rope and a weight hanging from it. You hold the bar out in front of you and wind the weight up by turning your wrists, then unwind it slowly. It is a very good forearm exercise.',
      steps: ['Stand holding the roller at arm-length in front of you at shoulder height, with an overhand grip and your hands about shoulder-width apart.', 'Roll the bar forward with your wrists (or your fingers) so the rope winds around the bar and the weight rises.', 'When the weight reaches the bar, slowly unroll it back down, keeping control all the way.', 'You can also wind it up in the opposite direction.', 'Keep your arms straight and your shoulders relaxed.'],
      breathe: 'Breathe steadily.', load: 'Use a light weight and do a few full runs up and down. Rest your arms between runs.',
      i: { set: ['Arms straight out in front at shoulder height, an overhand grip.'], steps: ['Wind the weight up with your wrists.', 'Unwind slowly under control.'], cues: ['Arms straight', 'Slow unwinding', 'Light weight'] }, a: { pos: 'The arms are fixed in shoulder flexion, so the deltoids isometrically hold the roller.', path: 'The forearm flexors and extensors alternate between winding and unwinding; the eccentric (unwinding) is the demanding half.' },
      mist: [['Using a weight that is too heavy', 'The forearms fail and the weight drops.', 'Use a light weight at first.'], ['Letting the weight drop or the rope run free', 'The weight yanks your wrists and elbows and the roller can hit your legs.', 'Wind and unwind slowly, keeping the rope under control all the way.']], stop: ['Pain in the wrists or elbows.'] } });
  X('curl', 'bb', 'Barbell Reverse Curl', 'reverse', { aka: ['Barbell reverse curl', 'Reverse Curl', 'Reverse Barbell Curl'] });
  X('curl', 'db', 'Dumbbell Reverse Curl', 'reverse', { aka: ['Dumbbell reverse curl'] });

  // ---- more curls
  X('curl', 'db', 'Concentration Curl', 'concentration', { aka: ['Concentration curl'], g: 'bench', tip: 'Sit on a bench, lean forward and rest the back of your upper arm against your inner thigh, and curl a single dumbbell. Your thigh keeps your upper arm still so the biceps do all the work.' });
  X('curl', 'db', 'Seated Double-Arm Hammer Curl', 'neutral seated', { aka: ['Seated double-arm hammer curl'], g: 'bench' });
  X('curl', 'cable', 'One-Arm Cable Curl', 'one', { aka: ['One-arm cable curl', 'Single-Arm Cable Curl'] });
  X('curl', 'mch', 'One-Arm Machine Curl', 'one machine', { aka: ['One-arm machine curl'], mc: 'curl' });
  X('curl', 'bb', 'Barbell Curl With Variable-Width Grip', 'varied', { aka: ['Barbell curl with variable-width grip', 'Variable-Width Grip Curl'], tip: 'Do some reps with a narrow grip and some with a wide grip (or move your hands between sets) to shift the work between the two heads of the biceps.' });
  X('curl', 'sheet', 'Sheet Curl', 'sheet', { aka: ['Sheet curl', 'Towel Curl'], t: 1, r: '8-15', k: 'E2',
    tip: 'Anchor a sheet or towel to a post, hold the ends with your palms up, lean back on straight arms and curl yourself toward your hands by bending your elbows. Your body weight is the resistance, so step your feet closer to make it harder.' });
  X('curl', 'bw', 'Long-Lever Inverted Curl', 'invert long', { aka: ['Long-lever inverted curl'], g: 'pullup', t: 2, r: '6-12', k: 'E3',
    tip: 'Hang under a low bar with your palms facing you and your body in a straight line, and curl yourself up by bending your elbows only. A straighter body (feet further out) makes the lever longer and the exercise harder.' });
  X('curl', 'bw', 'Short-Lever Inverted Curl', 'invert short', { aka: ['Short-lever inverted curl'], g: 'pullup', t: 1, r: '8-15', k: 'E2', tip: 'Bend your knees and keep your feet close to the bar to shorten the lever and make it easier.' });

  // ---- rotator cuff and shoulder care
  X('rotcuff', 'db', 'Dumbbell External Rotation', 'external', { aka: ['External Rotation', 'Dumbbell external rotation', 'Side-Lying External Rotation'] });
  X('rotcuff', 'db', 'Reclining Dumbbell External Rotation', 'external reclined', { aka: ['Reclining dumbbell external rotation'], g: 'bench' });
  X('rotcuff', 'db', 'Dumbbell Internal Rotation', 'internal', { aka: ['Internal Rotation', 'Dumbbell internal rotation'] });
  X('rotcuff', 'bw', 'YTWL', 'ytwl', { aka: ['YTWL raise', 'Y-T-W-L'], t: 1, r: '6-10', k: 'S1', m: 'SH:rear delts', s: 'BK:mid-back,BK:lower traps,SH:rotator cuff',
    ov: { own: 1,
      idea: 'YTWL is a set of four small raises done lying face down: you form the shapes of the letters Y, T, W and L with your arms. Together they work the muscles that hold your shoulder blades in place. Use very light weights, or none.',
      steps: ['Lie face down on the floor or on an incline bench with your head in line with your spine.', 'Y: raise your straight arms overhead at a diagonal, with your thumbs up, then lower them.', 'T: raise your straight arms out to your sides, with your thumbs up, then lower them.', 'W: bend your elbows and pull them down and back so that your arms make a W, squeezing your shoulder blades together, then return.', 'L: with your upper arms at your sides and your elbows bent to 90 degrees, rotate your forearms up so that your hands point toward the ceiling, then lower.'],
      breathe: 'Breathe steadily; do not hold your breath.', load: 'Do slow reps of each letter using no weight, then add very light weights if needed.',
      i: { set: ['Lying face down, forehead down, the neck long.'], steps: ['Raise the arms in the shape of each letter, one after another.', 'Squeeze the shoulder blades each time.'], cues: ['Light', 'Squeeze the shoulder blades', 'Neck long'] }, a: { pos: 'A prone, neutral-neck position with the scapulae set before each raise.', path: 'Y trains the lower trap in elevation; T the mid-trap and rear delt; W external rotation with retraction; L the external rotators.' },
      mist: [['Using weights that are too heavy', 'The upper traps take over.', 'Use very light weights or none.'], ['Craning the neck up', 'The neck is strained.', 'Keep your head in line with your spine.']], stop: ['Pain in the shoulder.'] } });
  X('pullover', 'kb', 'Kettlebell Pullover', '', { aka: ['Kettlebell pullover'], g: 'bench', t: 1 });
  X('pullover', 'kb', 'Single-Arm Kettlebell Pullover', 'one', { aka: ['Single-arm kettlebell pullover'], g: 'bench', t: 1 });
})(typeof window !== 'undefined' ? window : globalThis);
