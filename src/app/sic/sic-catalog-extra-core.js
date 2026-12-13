/* ============================================================================================
   SIC exercise catalog (v0.8.0) - extra exercises, CORE: crunches, sit-ups, leg raises, rollouts, planks and holds, calisthenics core skills, twists, neck.
   ============================================================================================ */
(function (root) {
  'use strict';
  var C = root.SICCAT, X = C.X, A = C.A;

  // ---- crunches
  X('crunch', 'bw', 'Crunch', '', { aka: ['Crunches', 'Abdominal Crunch', 'Crunch / Crunches', 'Floor Crunch', 'Ab Crunch'], t: 1 });
  X('crunch', 'ball', 'Stability Ball Crunch', 'unstable', { aka: ['Stability Ball Abdominal Crunch', 'Swiss Ball Crunch', 'Exercise Ball Crunch'], t: 1,
    tip: 'Sit on a stability ball and walk your feet forward until the ball supports your lower back, then curl your ribs toward your hips. The ball lets your back go into a slight arch at the bottom, which gives a longer range, but it also wobbles, so keep your feet wide.' });
  X('crunch', 'bw', 'Oblique Crunch', 'oblique', { aka: ['Side crunch', 'Side Crunch', 'Oblique crunch'], m: 'AB:obliques', s: 'AB:abs', t: 1 });
  X('crunch', 'bw', 'Incline Oblique Crunch', 'oblique incline', { aka: ['Incline oblique crunch'], g: 'bench', m: 'AB:obliques', s: 'AB:abs', t: 1 });
  X('crunch', 'mch', 'Machine Oblique Crunch', 'oblique machine', { aka: ['Machine oblique crunch'], mc: 'abs', m: 'AB:obliques', s: 'AB:abs', t: 1 });
  X('crunch', 'cable', 'Rope Oblique Crunch', 'oblique rope', { aka: ['Rope oblique crunch'], m: 'AB:obliques', s: 'AB:abs', t: 1 });
  X('crunch', 'cable', 'Cable Standing Oblique Crunch', 'oblique standing', { aka: ['Cable Oblique Crunch', 'Cable Oblique Crunch / Cable Standing Oblique Crunch'], m: 'AB:obliques', s: 'AB:abs', t: 1 });

  // ---- sit-ups
  X('situp', 'bw', 'Sit-Up', '', { aka: ['Sit-up', 'Sit-Up / Sit-up', 'Sit Ups', 'Situps', 'Sit-ups'], t: 1 });
  X('situp', 'bw', 'Bent-Knee Sit-Up', 'kneesbent', { aka: ['Bent-knee sit-up', 'Bent-Knee Sit-Up / Bent-knee sit-up', 'Floor Sit-Up', 'Floor sit-up'], t: 1,
    tip: 'Sit on the floor with bent knees and your feet anchored (under a bar, or held by a partner). Bent knees take some of the work off the hip flexors.' });
  X('situp', 'bw', 'Straight-Leg Sit-Up', 'straight', { aka: ['Straight-leg sit-up', 'Straight-Leg Sit-Up / Straight-leg sit-up'], t: 1, k: 'L2',
    tip: 'With your legs straight, the hip flexors do more of the work and your lower back is pulled on more. Keep the movement smooth and stop if your lower back complains.' });
  X('situp', 'bw', 'Twisting Sit-Up', 'twist', { aka: ['Twisting sit-up', 'Twisting Sit-Up / Twisting sit-up'], m: 'AB:abs', s: 'AB:obliques,~hip flexors', t: 1 });
  X('situp', 'bw', 'Seated Sit-Up', '', { aka: ['Seated sit-up'], g: 'bench', t: 1, tip: 'Start sitting upright on a bench or the floor with your feet secured, lean back under control and then sit back up. Keep your back from collapsing into a deep round.' });
  X('situp', 'bw', 'Twisting Seated Sit-Up', 'twist', { aka: ['Twisting seated sit-up'], g: 'bench', m: 'AB:abs', s: 'AB:obliques,~hip flexors', t: 1 });
  X('situp', 'bw', 'Toe-Touch Sit-Up', 'toetouch', { aka: ['Toe Touch Sit Ups', 'Toe touch sit-ups', 'Toe Touch Sit-Up'], t: 1, tip: 'Sit up and reach your hands toward your toes at the top, keeping your arms straight.' });

  // ---- V-ups and folding holds
  X('vup', 'bw', 'V-Up', '', { aka: ['V-up', 'V Up', 'V-Ups', 'Jack Knife', 'Jackknife Sit-Up'], t: 1 });
  X('vup', 'bw', 'Single-Leg V-Up', 'onelegged', { aka: ['Single-leg V-up'], t: 1 });
  X('vup', 'med', 'Single-Leg V-Up With Medicine Ball', 'onelegged med', { aka: ['Single-leg V-up with medicine ball'], t: 1, g: 'med' });
  X('vup', 'ball', 'Stability Ball Jackknife', 'unstable jackknife', { aka: ['Stability ball jackknife', 'Swiss Ball Jackknife'], t: 2, k: 'L2 S2 W2',
    tip: 'Put your shins on a stability ball in a push-up position, and pull your knees in toward your chest by rolling the ball in with your hips. Roll the ball back out slowly. Your arms hold your upper body, so keep your shoulders stacked over your hands.' });
  X('vup', 'bw', 'V-Sit', 'vsit', { aka: ['V Sits', 'V sit', 'V-sit', 'V Sit'], t: 1, r: '10-30s', k: 'L2',
    ov: { own: 1,
      idea: 'A V-sit is a hold where you balance on your sit bones with your legs and torso lifted, making a V shape. It works your abs and hip flexors, and it is a very good step toward the L-sit.',
      steps: ['Sit on the floor, knees bent, with your hands by your hips.', 'Lean back a little and lift your feet off the floor, keeping your chest tall and your back flat.', 'Straighten your legs as far as you can, so that your body makes a V, and reach your arms forward alongside your legs.', 'Hold for the time on your plan while breathing steadily.', 'Lower your feet to the floor under control.'],
      breathe: 'Breathe steadily; do not hold your breath.', load: 'Start with a short hold with bent knees. Straighten your legs more as you get stronger.',
      i: { set: ['A flat floor and a soft mat if you want.'], steps: ['Lean back and lift the feet.', 'Straighten the legs into a V.', 'Hold and breathe.'], cues: ['Chest tall', 'Back flat', 'Reach forward'] },
      a: { pos: 'A neutral spine balanced on the sit bones with the hip angle near 60 degrees.', path: 'An isometric hold: the hip flexors and the abs work together, so keep the ribs down and the lower back flat.', prog: 'Bend the knees, then straighten the legs, then move to the L-sit.' },
      mist: [['Rounding the back', 'The lower back takes strain and you lose the balance.', 'Sit tall and bend your knees if needed.']], stop: ['Pain in the lower back.'] } });
  A('vup', 'bw', 'Hollow Body Hold', 'hollow', { aka: ['Hollow Hold', 'Hollow hold', 'Hollow Body', 'Hollow body hold'],
    ov: { own: 1,
      idea: 'A hollow body hold is a hold lying on your back with your shoulders and legs lifted off the floor, shaped like a shallow banana. It teaches you to keep your lower back pressed into the floor and your abs tight. It is the base of many gymnastics skills.',
      feel: 'You should feel your whole front trunk working, especially the lower abs.',
      steps: ['Lie on your back with your arms stretched overhead and your legs straight.', 'Press your lower back into the floor and tighten your stomach.', 'Lift your shoulders and your legs a few inches off the floor, keeping your lower back pressed down.', 'Hold, breathing steadily. If your lower back starts to lift, raise your legs a little or bend your knees.', 'Lower slowly.'],
      breathe: 'Breathe steadily; do not hold your breath.', load: 'Start with a short hold. Make it harder by moving your arms overhead and your legs lower.',
      i: { set: ['A mat on a flat floor.'], steps: ['Press the lower back into the floor.', 'Lift the shoulders and legs and hold.'], cues: ['Back pressed down', 'Ribs down', 'Legs higher if the back lifts'] },
      a: { pos: 'A posterior pelvic tilt with the ribs drawn down and the arms overhead.', path: 'Isometric. The lever length is set by arm and leg position: arms overhead and straight legs form the longest lever.', prog: 'Tuck, then single-leg extended, then straight, then arms overhead.' },
      mist: [['Letting the lower back arch off the floor', 'The spine takes strain and the abs do less.', 'Raise your legs or bend your knees until your back stays down.']], stop: ['Pain in the lower back or the neck.'] } });
  A('vup', 'bw', 'L-Sit', 'lsit', { aka: ['L-sit', 'L Sit', 'L-Sit Hold'], motion: 'lsit',
    ov: { own: 1,
      idea: 'An L-sit is a hold where you support your body on your hands with straight arms and your legs stretched out in front of you, making an L. It builds a very strong abs, hip flexor and shoulder combination.',
      steps: ['Sit on the floor between two parallettes, blocks or sturdy chairs, with your hands on them beside your hips and your legs straight out in front of you.', 'Straighten your arms, push your shoulders down and lift your body so that your hips are off the floor.', 'Lift your legs so that they are straight and level with the floor if you can.', 'Hold for the time on your plan, with your shoulders pushed down and away from your ears.', 'Lower yourself under control.'],
      breathe: 'Breathe steadily; do not hold your breath.', load: 'Start with tucked knees and short holds. Then straighten one leg, then both.',
      i: { set: ['Parallettes, blocks or sturdy chair seats, a mat under you.'], steps: ['Press down and lift the hips off the floor.', 'Lift the legs level and hold.'], cues: ['Push the floor down', 'Legs straight and level', 'Shoulders away from ears'] },
      a: { pos: 'The shoulders are depressed, the arms locked out and the pelvis in a slight posterior tilt; the legs are lifted to horizontal.', path: 'An isometric hold: hip flexors and abs hold the legs, the shoulder depressors and the triceps hold the body.', prog: 'Tucked L-sit, one-leg L-sit, full L-sit, then raise the legs above horizontal (V-sit).' },
      mist: [['Shrugging the shoulders to the ears', 'The shoulders lose their strength and you sag.', 'Press down so that your shoulders stay low.'], ['Bending the arms', 'You lose the support and drop.', 'Keep your arms locked.']], stop: ['Pain in the wrists, shoulders or lower back.'] } });

  // ---- leg raises and hip flexion
  X('legraise', 'bw', 'Leg Raise', '', { aka: ['Leg raise', 'Lying Leg Raise', 'Leg Raises'], t: 1 });
  X('legraise', 'bw', 'Lying Straight-Leg Raise', '', { aka: ['Lying straight-leg raise'], t: 1 });
  X('legraise', 'bw', 'Incline Leg Raise', 'incline', { aka: ['Incline leg raise'], g: 'bench', t: 1 });
  X('legraise', 'db', 'Dumbbell Incline Leg Raise', 'incline weighted', { aka: ['Dumbbell incline leg raise'], g: 'bench', t: 1, tip: 'Hold a light dumbbell between your feet (or a lighter one at first) and raise your legs on an incline bench, with your head at the top of the incline and your hands gripping the bench behind your head.' });
  X('legraise', 'bw', 'Hanging Leg Raise With Twist', 'hanging twist', { aka: ['Hanging leg raise with twist'], g: 'pullup', t: 2, tip: 'Raise your legs and turn them to one side at the top, so that your obliques work as well, then lower slowly and do the other side.' });
  X('legraise', 'bw', 'Oblique Hanging Leg Raise', 'hanging twist', { aka: ['Oblique hanging leg raise'], g: 'pullup', t: 2 });
  X('legraise', 'bw', 'Hanging Leg Raise With Reverse Crunch', 'hanging reverse', { aka: ['Hanging leg raise with reverse crunch'], g: 'pullup', t: 2, tip: 'Raise your legs to hip height, and then curl your hips up toward your chest, with a small movement of your pelvis, before lowering with control.' });
  X('legraise', 'bw', 'Seated Knee-Up', 'seatedknee', { aka: ['Seated knee-up', 'Seated Knee Tuck'], g: 'bench', t: 1, tip: 'Sit at the end of a bench holding the sides, lean back a little, and pull your knees in toward your chest, then extend your legs again without letting your feet touch the floor.' });
  X('legraise', 'partner', 'Partner-Assisted Oblique Raise', 'partner twist', { aka: ['Partner-assisted oblique raise'], t: 2, tip: 'Lie on your back with your partner standing at your head and holding your hands or shoulders. Raise your straight legs together to one side and lower them with control. Your partner can also push your legs back down for a challenge.' });
  X('legraise', 'mch', 'Hip Flexor Machine', 'machine', { aka: ['Hip flexor machine'], mc: 'abs', t: 1, m: 'AB:hip flexors', s: 'AB:abs', tip: 'A strap across your lower thighs transmits the machine\'s resistance. Sit upright, pull your knees up toward your chest, and let them down slowly.' });

  // ---- rollouts and anti-extension
  X('rollout', 'ball', 'Stability Ball Rollout', 'ball', { aka: ['Stability ball rollout', 'Swiss Ball Rollout'], t: 1, tip: 'Kneel in front of a stability ball with your forearms on it, and roll it forward by straightening your arms and body, keeping a straight line from your knees to your head. Stop where you can still pull back, and use your abs to return.' });
  X('rollout', 'slider', 'Sliding Rollout From Knees', 'slide knees', { aka: ['Sliding rollout from knees'], t: 1, tip: 'Kneel and put your hands on sliders (or towels on a smooth floor), and slide your hands forward as your body lowers into a long line, then pull them back in using your abs.' });
  X('rollout', 'wheel', 'Standing Ab Wheel Rollout', 'wheel standing', { aka: ['Standing rollout', 'Standing Rollout', 'Standing ab wheel rollout'], g: 'wheel', t: 2, k: 'L3 S2 W1',
    tip: 'This is the hardest version: you start standing and roll out as far as you can control until your body is nearly horizontal. Work up to it through kneeling rollouts, and stop where your lower back starts to sag.' });
  X('plank', 'slider', 'Sliding Body Saw', 'saw', { aka: ['Sliding body saw', 'Body Saw'], t: 1, tip: 'Get into a forearm plank with your feet on sliders (or towels), and rock your body back and forth by pushing with your forearms, so that you move like a saw. Keep your body in a straight line and your stomach tight.' });
  X('plank', 'bw', 'Max-Tension Plank', 'maxtension', { aka: ['RKC plank', 'RKC Plank', 'Hard-Style Plank', 'Hardstyle Plank', 'High-Tension Plank'], t: 1, r: '10-20s', k: 'W1 S1',
    ov: { own: 1,
      idea: 'A max-tension plank is a short plank where you squeeze everything as hard as you can: your glutes, thighs, stomach and fists. It is much harder than a normal plank, so it is held for short times of 10 to 20 seconds.',
      steps: ['Get into a forearm plank with your elbows under your shoulders and your feet about shoulder-width apart.', 'Tuck your tailbone slightly and squeeze your glutes as hard as you can.', 'Pull your elbows toward your toes (without moving them) and squeeze your fists, tensing your stomach.', 'Brace your thighs by pulling your kneecaps up.', 'Hold for a short time with short, sharp breaths, then rest.'],
      breathe: 'Take short, sharp breaths through your tightened stomach.', load: 'Keep the holds short and few. If your form drops, the set is over.',
      i: { set: ['A mat, forearms flat, elbows under the shoulders.'], steps: ['Tuck the tailbone and squeeze the glutes.', 'Pull the elbows toward the toes and make fists.', 'Hold for a short time.'], cues: ['Squeeze everything', 'Tuck the tailbone', 'Short breaths'] },
      a: { pos: 'A posterior pelvic tilt, a full-body co-contraction and a slight protraction of the shoulder blades.', path: 'The hold is short and maximal: the irradiation of tension from glutes to fists raises the total demand.', prog: 'Add time first, then reduce points of contact (single-arm or single-leg).' },
      mist: [['Holding it as long as a regular plank', 'The tension drops and the form is lost.', 'Keep it short and sharp.']], stop: ['Pain in the lower back.'] } });
  X('plank', 'bw', 'Single-Arm Plank', 'onearm', { aka: ['Single Arm Plank', 'Single arm plank', 'One-Arm Plank'], t: 2, tip: 'Hold a plank with one hand behind your back, or lift one hand off the floor. Widen your feet to help your balance, and do not let your hips twist.' });
  X('plank', 'bw', 'Single-Leg Plank', 'oneleg', { aka: ['Single-leg plank', 'Single Leg Plank'], t: 2, tip: 'Hold a plank and lift one foot a few inches off the floor. Keep your hips level and squeeze your glutes.' });
  X('plank', 'bw', 'Feet-Elevated Two-Point Plank', 'feetup twopoint', { aka: ['Feet-elevated two-point plank'], g: 'bench', t: 2, tip: 'Put your feet on a bench, lift one arm and the opposite leg at the same time, and hold. It is a very demanding anti-rotation and balance exercise.' });
  X('plank', 'bw', 'Long-Lever Posterior Pelvic Tilt Plank', 'longlever', { aka: ['Long-lever posterior pelvic tilt plank'], t: 2, tip: 'Take a plank with your elbows placed forward of your shoulders (a longer lever), tuck your tailbone under to flatten your lower back, and hold.' });
  X('plank', 'bw', 'Mountain Climber', 'climber', { aka: ['Mountain Climbers', 'Mountain climbers', 'Mountain climber'], t: 2, r: '20-40s', k: 'W2 S1', motion: 'mountain',
    ov: { own: 1,
      idea: 'Mountain climbers are a quick running movement in a push-up position. You drive your knees toward your chest one at a time while holding your body steady, which works your abs, shoulders and legs and raises your heart rate.',
      steps: ['Start in a push-up position with your hands under your shoulders and your body in a straight line.', 'Drive one knee toward your chest, keeping your hips low.', 'Switch legs quickly, driving the other knee forward as the first leg goes back.', 'Keep alternating at a pace you can control, with your hips from rising or bouncing.', 'Work for the time on your plan.'],
      breathe: 'Breathe steadily in a rhythm with your legs.', load: 'Hold for a short time, with a rest between sets. Slow the pace if your form drops.',
      i: { set: ['A firm floor, hands under the shoulders, a straight body.'], steps: ['Drive each knee toward the chest in turn.', 'Keep the hips low and level.'], cues: ['Hips low', 'Shoulders over hands', 'Steady rhythm'] },
      a: { pos: 'A rigid high plank with the shoulders stacked over the wrists.', path: 'The hip flexors drive the knee while the abs resist extension; a faster pace turns it into a conditioning exercise.', prog: 'Increase the pace or the time; use sliders for a more demanding core version.' },
      mist: [['Bouncing the hips up', 'The abs do less and the exercise loses its point.', 'Keep your hips level with your shoulders.']], stop: ['Pain in the wrists, shoulders or lower back.'] } });
  X('crawl', 'bw', 'Bear Crawl', 'bear', { aka: ['Bear crawl'], t: 2, r: '20-40s', k: 'W2 S1 K1', motion: 'bear',
    ov: { own: 1,
      idea: 'A bear crawl is crawling on your hands and feet with your knees just off the floor. It works the shoulders, trunk and legs together and raises your heart rate.',
      steps: ['Start on your hands and knees, with your shoulders stacked over your hands and your hips over your knees.', 'Tuck your toes and lift your knees about an inch off the floor, keeping your back flat.', 'Move your opposite hand and foot forward together (right hand with left foot), keeping your hips low and level.', 'Take small, controlled steps, keeping your knees just off the floor.', 'Crawl for the distance or time on your plan, and you can go backward as well.'],
      breathe: 'Breathe steadily; do not hold your breath.', load: 'Crawl forward a short distance, rest, and repeat. Longer and faster crawls make it a conditioning exercise.',
      i: { set: ['A clear path of 5 to 10 metres.'], steps: ['Lift the knees an inch off the floor.', 'Move opposite hand and foot together, with a flat back.'], cues: ['Knees low', 'Flat back', 'Opposite hand and foot'] },
      a: { pos: 'A quadruped plank with the knees an inch off the floor and the spine neutral.', path: 'A contralateral gait: the shoulders and hips resist rotation as limbs advance.', prog: 'Increase the distance, add a pause every few steps, or go backward and sideways.' },
      mist: [['Letting the hips rise', 'The shoulders take more and the trunk less.', 'Keep your hips level.']], stop: ['Pain in the wrists or shoulders.'] } });

  // ---- calisthenics core skills
  A('legraise', 'bw', 'Dragon Flag (Negative)', 'dragon negative', { aka: ['Dragon flag negative', 'Negative Dragon Flag'], g: 'bench', motion: 'dragonflag' });
  X('legraise', 'bw', 'Dragon Flag', 'dragon', { aka: ['Dragon flag', 'Dragon Flags'], g: 'bench', t: 2, r: '2-5', k: 'L3 S2', motion: 'dragonflag',
    ov: { own: 1,
      idea: 'A dragon flag is a very hard core exercise. You lie on a bench holding on behind your head, lift your whole body (straight, resting only on your shoulders) up into a line, and then lower it slowly. It needs a very strong trunk.',
      steps: ['Lie on your back on a bench and grip it behind your head, with your arms straight.', 'Lift your legs and hips up so that your body is vertical, resting on your shoulders and upper back.', 'Keeping your body straight, slowly lower it toward the bench, without bending at the hips.', 'Stop just above the bench, with your body straight, then lift again, or lower fully and restart.', 'Start with the negative (lowering only) and bent knees.'],
      breathe: 'Breathe out as you lift and breathe in as you lower.', load: 'Do slow reps, or just the lowering phase. It is easy to pull your lower back, so progress slowly.',
      i: { set: ['A sturdy bench or an anchor behind your head.'], steps: ['Lift the body into a vertical line from the shoulders.', 'Lower slowly, keeping the line.'], cues: ['One straight line', 'Slow lowering', 'Do not bend at the hips'] },
      a: { pos: 'A vertical body line from the upper back, with the pelvis in posterior tilt and the arms holding the bench.', path: 'The lever lengthens as you lower; the abs resist extension through the whole range, so shorten the lever (a tuck) to start.', prog: 'Tucked, one leg extended, negative dragon flag, full dragon flag.' },
      mist: [['Bending at the hips', 'It becomes a leg raise and loses the point.', 'Keep your body straight.'], ['Arching the lower back', 'The lower back takes the load.', 'Tuck your pelvis and shorten the lever.']], stop: ['Pain in the lower back or the neck.'] } });
  X('antirot', 'bw', 'Human Flag', 'flag', { aka: ['Human flag', 'Human Flag Hold'], g: 'pullup', t: 3, r: '3-10s', k: 'S3 W3 L2', motion: 'humanflag',
    ov: { own: 1,
      idea: 'A human flag is a hold where you grip a vertical pole with both hands and hold your body out sideways, straight and level, like a flag. It needs a lot of strength in the shoulders and the sides of the trunk.',
      steps: ['Stand next to a vertical pole. Reach one hand overhead and grip the pole, and put the other hand lower on the pole with the elbow nearly straight.', 'Push with the lower arm and pull with the upper arm as you lift your body sideways off the floor.', 'Bring your body into a straight horizontal line, with your legs together and your trunk tight.', 'Hold for a few seconds, then lower under control.', 'Start with tuck variations, with your knees pulled up.'],
      breathe: 'Breathe steadily; do not hold your breath.', load: 'Start with a tucked flag for just a moment. Work up gradually: the shoulders and the obliques need time.',
      i: { set: ['A sturdy vertical pole or post, a soft landing.'], steps: ['Push down with the lower arm and pull with the upper arm.', 'Lift the body to a horizontal line and hold.'], cues: ['Push and pull', 'Body straight', 'Tuck first'] },
      a: { pos: 'The top arm pulls and the bottom arm pushes in a couple; the obliques and the lats hold the body in lateral flexion.', path: 'Progress from tucked to one-leg-extended to straddle to full.', prog: 'Build with vertical flag raises and the side plank.' },
      mist: [['Trying the full flag before you are ready', 'The shoulders and the ribs take a heavy load.', 'Use tuck variations for a long time.']], stop: ['Pain in the shoulder, rib cage or lower back.'] } });
  X('twist', 'bw', 'Windshield Wiper', 'wiper', { aka: ['Windshield wiper', 'Windshield Wipers'], g: 'pullup', t: 2, r: '4-10', k: 'L2 S2 W1', motion: 'wiper',
    ov: { own: 1,
      idea: 'A windshield wiper has you hang from a bar (or lie on the floor holding on to something behind your head) with your legs lifted straight, and sweep your legs from side to side like a wiper on a car. It works the obliques and the whole trunk very hard.',
      steps: ['Hang from a bar, or lie on your back holding a bench leg behind your head, with your legs together and straight up above your hips.', 'Keeping your legs together and straight, lower them slowly to one side as far as you can control, without letting your shoulders move.', 'Bring them back up to the middle with control.', 'Lower to the other side.', 'Keep alternating. Bend your knees if you need to shorten the lever.'],
      breathe: 'Breathe out as you bring your legs up and breathe in as you lower them.', load: 'Do slow, controlled reps on each side. Start on the floor with bent knees.',
      i: { set: ['A bar to hang from, or a heavy bench to hold behind your head.'], steps: ['Lower the straight legs to one side.', 'Bring them back to the middle and go to the other side.'], cues: ['Legs together', 'Shoulders still', 'Slow'] },
      a: { pos: 'A hanging or supine piked position with the legs vertical and the pelvis tucked.', path: 'The legs travel through a large arc of trunk rotation; keep the ribs and shoulders still so that the obliques, not the spine, do the work.', prog: 'Bent-knee version, then straight legs, then a bigger range.' },
      mist: [['Letting the shoulders rotate with the legs', 'The load goes into the spine.', 'Keep the shoulders pinned and use a smaller range.']], stop: ['Pain in the lower back.'] } });
  X('crunch', 'bw', 'Ab Vacuum', 'vacuum', { aka: ['Ab vacuum', 'Stomach Vacuum'], t: 1, r: '5-10s', m: 'AB:deep core', k: '', motion: 'plank',
    ov: { own: 1,
      idea: 'An ab vacuum is a hold where you breathe out and pull your belly in toward your spine as far as you can, and then tighten it. It works the deepest abdominal muscle, the transversus abdominis, and teaches you to brace.',
      steps: ['Stand upright with your hands on your hips.', 'Breathe out about 70 percent of your air.', 'Pull your belly in, bringing your belly button toward your spine.', 'Once you have pulled it in as far as you can, tighten your abs while staying upright.', 'Hold briefly, then let your breath out slowly and relax.'],
      breathe: 'Breathe out most of your air before the hold, and take small breaths while you hold if you need to.', load: 'Do a few short holds. It is a slow, deliberate contraction and not a way to make your belly look smaller.',
      i: { set: ['Stand tall with your hands on your hips.'], steps: ['Breathe out and pull the belly in.', 'Tighten and hold, then relax.'], cues: ['Belly button to spine', 'Stay tall', 'Slow release'] },
      a: { pos: 'A tall stance with the ribs stacked over the pelvis.', path: 'An isometric, volitional contraction of the transversus abdominis at a low lung volume.', prog: 'Practise on all fours, then lying, then standing, then during other exercises.' },
      mist: [['Leaning forward or rounding the back', 'The contraction moves to other muscles.', 'Stay tall.']], stop: ['Dizziness or lightheadedness.'] } });

  // ---- twists
  X('twist', 'bw', 'Broomstick Twist', 'broom', { aka: ['Broomstick twist'], g: 'bench', t: 1, tip: 'Sit tall at the end of a flat bench with a broomstick resting across your upper back. Rotate your ribcage to one side and then the other, keeping your hips still. You should feel the waist muscles on the opposite side doing the work as you turn.' });
  X('twist', 'bw', 'Oblique Twist', 'standing', { aka: ['Oblique twist'], t: 1 });

  // ---- neck
  X('neck', 'bw', 'Manual Neck Isohold', 'isohold', { aka: ['Manual neck isohold', 'Neck Isometric', 'Neck Isometrics'], t: 1, r: '10-15s', k: 'N2',
    ov: { own: 1,
      idea: 'A manual neck isohold is a gentle hold against your own hand. You press your head into your hand (forward, back or to the side) without moving. It strengthens the neck muscles with very little strain.',
      steps: ['Sit or stand tall with your shoulders relaxed.', 'Put the palm of one hand against your forehead (or the side of your head, or the back of your head).', 'Push your head into your hand with a gentle, smooth effort, and push back with your hand so that nothing moves.', 'Hold briefly while breathing normally.', 'Relax slowly, then repeat in each direction.'],
      breathe: 'Breathe normally throughout. Do not hold your breath.', load: 'Use about half of your effort, and do a few holds in each direction. Increase the effort slowly over weeks.',
      i: { set: ['Sit tall with a neutral neck.'], steps: ['Press the head into the hand with a smooth effort and hold.', 'Release slowly.'], cues: ['Smooth effort', 'Nothing moves', 'Keep breathing'] },
      a: { pos: 'A neutral cervical spine, with the chin slightly tucked.', path: 'An isometric contraction, building gradually to a submaximal effort over 2 to 3 seconds and releasing at the same rate.', prog: 'Increase the effort and the time; add a band or a partner later.' },
      mist: [['Pushing hard and jerking', 'Sudden force strains the neck.', 'Build the effort smoothly.']], stop: ['Dizziness, tingling or pain down the arm.'] } });
  X('neck', 'bw', 'Neck Bridge', 'bridge', { aka: ['Neck bridge', 'Wrestler\'s Bridge'], t: 1, r: '10-20s', k: 'N3', g: '',
    ov: { own: 1,
      idea: 'A neck bridge is a hold where you arch your body up onto your head and feet, like a wrestler. It builds a very strong neck, but it also puts a lot of load on the neck, so it is an advanced exercise that you should build up to very slowly, and you should skip it if you have any neck problems.',
      feel: 'You should feel your neck muscles and your glutes working. You should not feel any pain or pinching in your neck.',
      steps: ['Lie on your back on a soft mat with your knees bent and your feet flat, a bit wider than your hips.', 'Put your hands on your chest or by your sides, and roll back onto the top of your head, using your hands lightly if you need help.', 'Press through your feet and lift your hips so that your body makes an arch, with most of the weight on your feet and your head lightly on the mat.', 'Hold, then lower your hips and roll back down slowly.', 'Do it very gently at first, with only a small part of your weight on your head.'],
      breathe: 'Breathe normally; do not hold your breath.', load: 'Start with a very small arch for a few seconds and take your hands away only when you are very comfortable. Build slowly over weeks.',
      i: { set: ['A thick, soft mat and enough space around you.'], steps: ['Roll onto the top of the head with most of the weight on your feet.', 'Hold, then roll back down.'], cues: ['Most of the weight on the feet', 'Slow', 'Stop with any pinch'] },
      a: { pos: 'The contact point is the crown of the head with the neck neutral to slightly extended; the hips are lifted by the glutes and the hamstrings.', path: 'An isometric hold; start with minimal head load, and lengthen the hold before increasing the load.', prog: 'Increase the head load slowly, then the hold time.' },
      mist: [['Putting too much weight on the head too early', 'The neck joints and discs take a high load.', 'Keep most of the weight on your feet and build slowly.'], ['Doing it on a hard surface', 'The head and neck are hurt.', 'Use a thick mat.']],
      stop: ['Any neck pain, pinching, tingling, numbness or dizziness.', 'Pain that radiates down an arm.'] } });
})(typeof window !== 'undefined' ? window : globalThis);
