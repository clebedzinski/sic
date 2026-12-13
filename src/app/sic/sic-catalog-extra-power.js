/* ============================================================================================
   SIC exercise catalog (v0.8.0) - extra exercises, KETTLEBELL AND POWER: swings, cleans, snatches, presses, carries, get-ups, mobility, jumps, and the cardio sessions the plans use.
   This is the LAST data file: it calls SICCAT.finish(), which adds the new exercises to the library as program-only rows (the routine generator and swap buttons never pick them).
   ============================================================================================ */
(function (root) {
  'use strict';
  var C = root.SICCAT, X = C.X, A = C.A;

  // ---- swings
  X('swing', 'kb', 'One-Hand Kettlebell Swing', 'one', { aka: ['Single Kettlebell One-Hand Swing, Inside Legs', 'Single Kettlebell One-Hand Swing, Outside Legs', 'One-Arm Kettlebell Swing', 'Single-Arm Kettlebell Swing'], t: 2,
    tip: 'Swing with one hand and keep your shoulders level and square: the bell wants to pull you around, and your trunk resists it. Do the same number of reps on each hand.' });
  X('swing', 'kb', 'Alternating-Hand Kettlebell Swing', 'alt', { aka: ['Single Kettlebell One-Hand Swing, Alternating Hands, Inside Legs', 'Hand-to-Hand Kettlebell Swing'], t: 2,
    tip: 'Switch hands at the top of the swing, when the bell is almost weightless. Keep the hips driving the bell and your eyes ahead.' });
  X('swing', 'kb', 'Double Kettlebell Swing', 'double', { aka: ['Double Kettlebell Swing, Inside Legs', 'Double Kettlebell Swing, Outside Legs', 'Two-Kettlebell Swing'], t: 3,
    tip: 'Swing a bell in each hand. The bells are heavier together, so keep them close to your body and your back flat. Start with lighter bells than you use for one.' });
  X('swing', 'kb', 'Dead-Stop Kettlebell Swing', 'deadstop', { aka: ['Dead Stop Swing (Power Swing)', 'Dead Stop Swing', 'Power Swing', 'Dead-stop swing'], t: 2,
    tip: 'Every rep starts and stops with the bell resting on the floor, a little behind your feet. Because there is no backswing, the hips must produce all of the power. Reset your setup each rep.' });
  X('swing', 'kb', 'T. Rex Kettlebell Swing', 'trex', { aka: ['Single Kettlebell T. Rex Swing With One Hand', 'T. rex swing', 'T-Rex Swing'], t: 2, k: 'L2 H1 W1',
    ov: { own: 1,
      idea: 'The T. rex swing is a one-hand swing where you bend your elbow to about 90 degrees on the way up, so the bell stays close to your body (like the short arms of the dinosaur). It is a practice drill for the kettlebell snatch, not a way to do a regular swing.',
      steps: ['Set up as for a one-hand swing: feet about shoulder-width apart, the bell on the floor a little in front of you, a flat back, and your free arm out for balance.', 'Hinge back, hike the bell between your legs, and then snap your hips forward as in a swing.', 'As the bell rises, bend your elbow to about 90 degrees and keep the bell close to your body, with the bell travelling up about as high as your chest.', 'Let the bell drop and hinge back to catch it between your legs, with a flat back.', 'Do the reps on one hand, then switch.'],
      breathe: 'Breathe out sharply as you snap your hips and breathe in as the bell drops.', load: 'Use a light kettlebell and do a few reps per hand. Use it to learn the path of the snatch before you try the full snatch.',
      i: { set: ['A clear floor, a kettlebell you can swing easily with one hand.'], steps: ['Hike the bell back and snap the hips.', 'Bend the elbow to 90 degrees as the bell rises, keeping it close.'], cues: ['Hips do the work', 'Elbow bends', 'Bell stays close'] },
      a: { pos: 'A hinge with a neutral spine and the shoulder packed.', path: 'The bell travels a shorter, vertical path than a swing: the elbow flexes on the way up so the bell is projected upward, not forward.', notes: ['This drill teaches the shorter arc that the snatch needs.'], prog: 'Move on to the snatch with a swing-to-snatch lead in.' },
      mist: [['Using it as your normal swing', 'It does not train the hip snap the same way.', 'Use it only as a snatch drill.'], ['Lifting with the arm instead of the hips', 'The shoulder takes the load and the swing loses its snap.', 'Let the hips drive the bell; the arm only guides it.']], stop: ['Pain in the lower back, shoulder or elbow.'] } });

  // ---- cleans
  X('clean', 'kb', 'One-Arm Kettlebell Clean', 'one', { aka: ['Single Kettlebell Clean', 'Kettlebell Clean', 'One-arm kettlebell clean', 'Single-Arm Kettlebell Clean'], t: 3 });
  X('clean', 'kb', 'Double Kettlebell Clean', 'double', { aka: ['Double kettlebell clean'], t: 3 });
  X('clean', 'kb', 'Dead-Stop Kettlebell Clean', 'deadstop', { aka: ['Dead Stop Clean', 'Dead-stop clean'], t: 3,
    tip: 'Every rep starts and stops with the bell on the ground between your feet, as in a kettlebell deadlift, and finishes in the rack position. It builds the habit of keeping your upper arm close to your ribs, and it is an explosive lift.' });
  X('clean', 'kb', 'Single Kettlebell Bottom-Up Clean', 'bottomup', { aka: ['Bottom-Up Clean', 'Bottom-up clean'], t: 3, k: 'L2 W3 S1',
    tip: 'Clean the bell so that it ends upside down, with the handle in your fist and the bell balanced above it (the bottom pointing up). It demands a lot of grip and control of the bell, so use a light one and keep your forearm vertical.' });
  X('clean', 'kb', 'Double Kettlebell Bottom-Up Clean', 'bottomup double', { aka: ['Double kettlebell bottom-up clean'], t: 3, k: 'L2 W3 S1' });
  X('clean', 'bb', 'Power Clean', 'power', { aka: ['Power clean'], g: 'rack', t: 3, r: '2-5', k: 'L3 W2 S2 K1' });
  X('clean', 'bb', 'Hang Clean', 'hang', { aka: ['Hang clean'], g: 'rack', t: 3, r: '2-5', k: 'L3 W2 S2 K1' });
  X('clean', 'bb', 'Hang Power Clean', 'hang power', { aka: ['Hang power clean'], g: 'rack', t: 3, r: '2-5', k: 'L3 W2 S2 K1' });
  X('clean', 'db', 'Dumbbell Hang Power Clean', 'hang power', { aka: ['Dumbbell hang power clean'], t: 3, r: '3-6' });

  // ---- snatches and jerks
  X('snatch', 'kb', 'One-Arm Kettlebell Snatch', 'one', { aka: ['Single Kettlebell Snatch With One Hand', 'Kettlebell Snatch', 'Single Kettlebell Snatch', 'Single-Arm Kettlebell Snatch'], t: 3 });
  X('snatch', 'kb', 'Double Kettlebell Snatch', 'double', { aka: ['Double kettlebell snatch'], t: 3 });
  X('snatch', 'kb', 'Single Kettlebell Snatch to Eccentric Press', 'one eccentric', { aka: ['Single kettlebell snatch to eccentric press'], t: 3,
    tip: 'Snatch the bell overhead, then lower it slowly to the rack position under control (the "eccentric press") before you drop it into the next swing.' });
  X('snatch', 'kb', 'Double Kettlebell Snatch to Eccentric Press', 'double eccentric', { aka: ['Double kettlebell snatch to eccentric press'], t: 3 });
  X('snatch', 'db', 'One-Arm Dumbbell Snatch', 'one', { aka: ['One-arm dumbbell snatch', 'Single-Arm Dumbbell Snatch', 'Dumbbell Snatch'], t: 3 });
  X('snatch', 'bb', 'Power Snatch', 'power', { aka: ['Power snatch'], g: 'rack', t: 3, r: '2-4', k: 'L3 W2 S3 K1' });
  X('snatch', 'bb', 'Hang Power Snatch', 'hang power', { aka: ['Hang power snatch'], g: 'rack', t: 3, r: '2-4', k: 'L3 W2 S3 K1' });
  X('snatch', 'bb', 'Muscle Snatch', 'muscle', { aka: ['Muscle snatch'], g: 'rack', t: 2, r: '3-5', k: 'L2 W2 S3',
    tip: 'A muscle snatch pulls the bar from the hips to overhead without re-bending the knees, so you must pull it high and fast and then turn the elbows over. Use a light bar. It is a good drill to learn the pull of the snatch.' });
  X('pushpress', 'bb', 'Barbell Push Press', '', { aka: ['Push Press', 'Push press', 'Barbell push press'], g: 'rack', t: 3, r: '3-6' });
  X('pushpress', 'bb', 'Push Jerk', 'jerk', { aka: ['Push jerk'], g: 'rack', t: 3, r: '2-5',
    tip: 'A push jerk starts like a push press, but you dip and drive and then drop quickly under the bar with your knees bent to catch it at lockout, standing up from there. It lets you lift more than a push press.' });

  // ---- kettlebell presses
  X('vpress', 'kb', 'Double Kettlebell Press', 'double', { aka: ['Double kettlebell press'], t: 3 });
  X('vpress', 'kb', 'Alternating Kettlebell Press', 'alt double', { aka: ['Alternating Press', 'Alternating press'], t: 3, tip: 'Press one bell all the way up and back to the rack before you press the other. Keep your trunk tall and your hips and legs firm.' });
  X('vpress', 'kb', 'See-Saw Press', 'seesaw double', { aka: ['See-saw press', 'Seesaw Press'], t: 3, tip: 'Press one bell overhead, and as you lower it to the rack, press the other bell up, so the bells move in opposite directions like a see-saw.' });
  X('vpress', 'kb', 'Sots Press', 'sots double', { aka: ['Sots Press With Double Kettlebells', 'Sots press', 'Double Kettlebell Sots Press'], t: 3, k: 'S3 K2 H2 W1',
    ov: { own: 1,
      idea: 'A Sots press is an overhead press done from the bottom of a deep squat. You hold two kettlebells in the rack position, sit into a deep squat, press the bells overhead while staying in the squat, then lower them to the rack and stand up. It builds shoulder strength and mobility and tests your balance and your hips.',
      feel: 'You should feel your shoulders and triceps pressing and your legs and trunk holding the deep squat.',
      steps: ['Clean two kettlebells to the rack position and stand with your feet about shoulder-width apart.', 'Squat down as deep as you can with your chest up and your elbows inside your knees, keeping the bells in the rack.', 'In the bottom of the squat, press both bells overhead until your arms are straight and your biceps are near your ears.', 'Lower the bells back to the rack, keeping your trunk tall and your midsection tight.', 'Stand up out of the squat, with the bells still in the rack, and repeat.'],
      breathe: 'Breathe out as you press and breathe in as you lower. Keep your midsection tight.', load: 'Use light bells and just a few reps. Practise the bottom squat with the bells racked first.',
      i: { set: ['Two bells in the rack position, a clear space, a flat floor.'], steps: ['Sit into a deep squat with the bells racked.', 'Press them overhead and lower back to the rack.', 'Stand up.'], cues: ['Stay deep', 'Chest tall', 'Press straight up'] },
      a: { pos: 'A deep squat with a neutral spine and the bells in the rack, the ribs stacked over the pelvis.', path: 'The press is a vertical line with the ribs staying down; the deep squat exposes any mobility limit in the hips, the ankles and the thoracic spine.', prog: 'Practise with one bell, a lighter bell, or hold onto a post for balance first.' },
      mist: [['Rising up out of the squat as you press', 'The legs start doing the work and you lose the point.', 'Stay in the deep squat until the bells are back in the rack.'], ['Leaning back', 'The lower back takes the load.', 'Keep your midsection tight and your ribs down.']], stop: ['Pain in the knee, shoulder or lower back.'] } });
  X('vpress', 'kb', 'Alternating Sots Press', 'sots alt double', { aka: ['Alternating sots press'], t: 3, tip: 'Do the Sots press, but press only one bell at a time: press it to the top and back to the rack before you start the other. Keep the deep squat and a straight back.' });
  X('vpress', 'kb', 'See-Saw Sots Press', 'sots seesaw double', { aka: ['See-saw Sots press', 'See-Saw Sots press'], t: 3, tip: 'Do the Sots press, pressing one bell all the way up; as you lower it, press the other bell up, as in a see-saw. Stay in the deep squat the whole time.' });
  X('vpress', 'kb', 'Bottom-Up Press', 'bottomup', { aka: ['Single Kettlebell Bottom-Up Press', 'Bottom-up press', 'Bottoms-Up Press'], t: 2, k: 'S2 W3',
    tip: 'Hold the bell upside down in the rack, with the bell above your hand and the handle in your fist, and press it overhead. It is not easy to keep the bell balanced, which makes your wrist, forearm and shoulder work hard. Use a light bell.' });
  X('vpress', 'kb', 'Double Kettlebell Bottom-Up Press', 'bottomup double', { aka: ['Double kettlebell bottom-up press'], t: 2, k: 'S2 W3' });
  X('hpress', 'kb', 'Double Kettlebell Floor Press', 'floor double', { aka: ['Double kettlebell floor press'], t: 2, k: 'S2 E1',
    tip: 'Lie on your back on the floor with a bell in each hand, your elbows on the floor, and press the bells up. The floor stops your elbows at the bottom, which keeps your shoulders safe.' });
  X('hpress', 'kb', 'Double Kettlebell Floor Press (Straight Legs)', 'floor double straightlegs', { aka: ['Straight Legs'], t: 2, k: 'S2 E1 L1',
    tip: 'The same as the double kettlebell floor press, but with your legs straight and your feet on the floor. Flatten your back, brace your abs and squeeze your glutes before you press. It works your trunk more and is harder, so learn the normal floor press first.' });
  X('hpress', 'kb', 'Double Kettlebell Bridge Floor Press', 'floor double bridge', { aka: ['Double kettlebell bridge floor press'], t: 2, k: 'S2 E1 H1',
    tip: 'Lift your hips into a glute bridge and hold them up while you press the bells. It adds work for the glutes and the trunk.' });
  X('hpress', 'db', 'Alternating One-Arm Dumbbell Press', 'alt one', { aka: ['Alternating one-arm dumbbell press', 'Alternating Dumbbell Bench Press'], g: 'bench', t: 2 });

  // ---- carries
  X('carry', 'kb', 'Single Kettlebell Suitcase Carry', 'suitcase', { aka: ['Single Kettlebell Farmer\'s Carry (Suitcase Carry)', 'Suitcase Carry', 'Suitcase carry', 'Single-Arm Farmer\'s Carry'], t: 2,
    tip: 'Carry one weight in one hand, like a suitcase, and stay perfectly upright without leaning to either side. The trunk muscles on the other side work to resist the pull. Switch hands halfway.' });
  X('carry', 'kb', 'Double Kettlebell Farmer\'s Carry', 'double', { aka: ['Farmer\'s Carry', 'Farmers Carry', 'Farmer\'s Walk', 'Farmers Walk', 'Farmer Walk'], t: 2 });
  X('carry', 'kb', 'Single Kettlebell Rack Carry', 'rack', { aka: ['Single kettlebell rack carry'], t: 2, tip: 'Hold one bell in the rack position at your shoulder and walk. It loads your trunk on one side and your front shoulder.' });
  X('carry', 'kb', 'Double Kettlebell Rack Carry', 'rack double', { aka: ['Double kettlebell rack carry'], t: 2 });
  X('carry', 'kb', 'Single Kettlebell Overhead Carry', 'overhead', { aka: ['Single kettlebell overhead carry', 'Waiter\'s Carry', 'Waiter Walk'], t: 2, k: 'S3 W1 L1', tip: 'Hold one bell overhead with a straight arm and your biceps near your ear, and walk slowly. Keep your ribs down and your shoulder packed. Use a light bell.' });
  X('carry', 'kb', 'Double Kettlebell Overhead Carry', 'overhead double', { aka: ['Double kettlebell overhead carry'], t: 2, k: 'S3 W1 L1' });
  X('carry', 'kb', 'Single Kettlebell Bottom-Up Carry', 'bottomup', { aka: ['Single kettlebell bottom-up carry', 'Bottoms-Up Carry'], t: 2, k: 'W3 S2', tip: 'Carry the bell upside down at the rack, keeping the bell balanced above your fist. It trains your grip, wrist and shoulder stability.' });
  X('carry', 'kb', 'Double Kettlebell Bottom-Up Carry', 'bottomup double', { aka: ['Double kettlebell bottom-up carry'], t: 2, k: 'W3 S2' });

  // ---- get-ups
  X('getup', 'kb', 'Kettlebell Get-Up', '', { aka: ['Kettlebell get-up', 'Turkish Get-Up', 'Turkish get-up', 'Turkish Getup', 'TGU', 'Get-Up'], t: 2 });
  X('getup', 'bw', 'Body-Weight Get-Up', 'naked', { aka: ['Body-Weight (i.e., "Naked") Get-Up', 'Naked Get-Up', 'Bodyweight Get-Up', 'Body-weight get-up'], t: 2, r: '3-5',
    tip: 'Do the get-up with a fist held up (no weight) to learn the steps. Learn it slowly: one step at a time, with a pause at each.' });
  X('getup', 'bw', 'Shoe Get-Up', 'shoe', { aka: ['Shoe get-up'], t: 1, r: '3-5', tip: 'Balance a shoe on your fist instead of a kettlebell. It teaches you to keep the arm straight and the hand steady during every step of the get-up, because the shoe falls if you move too fast.' });
  X('getup', 'sandbag', 'Sandbag Get-Up', 'sandbag', { aka: ['Sandbag get-up'], g: 'sandbag', t: 2, r: '3-5', tip: 'Carry a sandbag on your shoulder as you get up from the floor to standing and back. The shifting weight challenges your balance and your trunk.' });
  X('getup', 'kb', 'Bottom-Up Get-Up', 'bottomup', { aka: ['Bottom-up get-up', 'Bottoms-Up Get-Up'], t: 2, r: '2-4', k: 'S3 W3', tip: 'Do the get-up with the kettlebell upside down in your fist. The bell wobbles if your wrist or shoulder moves, so you must stay very steady. Use a light bell and learn the normal get-up first.' });
  X('getup', 'kb', 'Kettlebell Get-Up Plus Press', 'plus press', { aka: ['Kettlebell get-up plus press'], t: 2, r: '2-4', tip: 'Press the bell from the top of the get-up (when you are seated or kneeling) and then lower the bell back before you go down, so you add a press to each rep.' });

  // ---- mobility with a kettlebell
  X('kbmob', 'kb', 'Kettlebell Arm Bar', 'armbar', { aka: ['Kettlebell arm bar'], t: 1, r: '3-5', k: 'S2 W1', motion: 'armbar',
    ov: { own: 1,
      idea: 'A kettlebell arm bar is a slow floor drill: you lie on your back holding a kettlebell straight up above your shoulder, and roll onto your side while keeping your arm straight. It builds stability in the shoulder and mobility through the hips and trunk.',
      steps: ['Lie on the floor on your left side with a light kettlebell by your chest. Hold its handle in your left hand and cover that hand with your right.', 'Roll flat onto your back with the bell tucked at your ribs. Press it straight up with both hands, then let go with the right so that only the left hand holds it, arm vertical.', 'Turn your left thumb toward your head. Bend your left knee with the foot flat on the floor, and rest your right arm on the floor overhead.', 'Push off the left foot and roll slowly toward your right side, pivoting around your right arm and leg while the bell arm keeps pointing straight up.', 'Rest your head on your right arm and pause, then roll back the same way and bring the bell down with control.'],
      breathe: 'Breathe slowly and steadily throughout.', load: 'Use a light bell and slow reps per side. Move slowly and stop where you feel stable.',
      i: { set: ['A mat, a light kettlebell and plenty of room.'], steps: ['Press the bell straight up on your back.', 'Roll slowly toward the opposite side with the arm straight.'], cues: ['Arm straight', 'Thumb toward head', 'Slow'] },
      a: { pos: 'The shoulder is packed with the humerus stacked under the bell; the bell is held in a neutral wrist.', path: 'The roll is a thoracic rotation with the arm fixed: the stability of the shoulder is tested while the hips and the trunk move.', prog: 'Do it with no bell first, then a light bell, then a heavier bell.' },
      mist: [['Letting the arm bend or drift', 'The shoulder is not stable and the bell may fall.', 'Keep your arm straight and the bell above your shoulder.'], ['Rolling too fast or too far', 'The shoulder is pulled into a position it cannot control yet.', 'Move slowly and stop where you can still keep the bell steady overhead.']], stop: ['Pain in the shoulder or neck.'] } });
  X('kbmob', 'kb', 'Kettlebell Bent-Arm Bar', 'armbar bent', { aka: ['Kettlebell bent-arm bar'], t: 1, r: '3-5', k: 'S2 W1', motion: 'armbar',
    ov: { own: 1,
      idea: 'A bent-arm bar is set up like the arm bar, but you stay on your side with your top hip bent to 90 degrees and your knee on the floor. You hold the bell with a straight elbow and then bend your elbow, pulling it down and behind your upper back, as if you were scratching your back with your elbow.',
      steps: ['Set up as for the arm bar and roll onto your side, with your top hip bent to 90 degrees and your top knee on the floor.', 'Keep your head resting on the arm that is on the floor.', 'Hold the bell with your elbow straight, your thumb toward your head and your wrist neutral, with your forearm square to the floor.', 'Bend your elbow and pull it down and behind your upper back as far as is comfortable.', 'Return slowly and repeat, then lower the bell carefully and switch sides.'],
      breathe: 'Breathe slowly and steadily.', load: 'Use a light bell and slow reps per side.',
      i: { set: ['On your side, top hip bent to 90 degrees, knee on the floor.'], steps: ['Bend the elbow and pull it down behind your upper back.', 'Return slowly.'], cues: ['Slow', 'Elbow down and back', 'Head rests'] }, a: { pos: 'A side-lying position with the shoulder rotating freely and the trunk supported.', path: 'The elbow travels down and behind the thoracic spine, training external rotation and scapular control.' },
      mist: [['Forcing the elbow back', 'The shoulder is strained.', 'Move only as far as is comfortable.'], ['Using a bell that is too heavy', 'You cannot keep the arm steady and the bell can drop on you.', 'Start with a very light bell until the movement feels easy.']], stop: ['Pain in the shoulder.'] } });

  // ---- jumps
  X('jump', 'bw', 'Jumping Jacks', 'jacks', { aka: ['Jumping Jack', 'Jumping jacks', 'Star Jump'], t: 1, r: '20-40s', k: 'K1 A1', m: 'CF:calves', s: 'QD:quads,SH:side delts,~glutes', motion: 'jumpingjack',
    ov: { own: 1,
      idea: 'Jumping jacks are a simple warm-up and conditioning exercise: you jump your feet apart while your arms swing overhead, and then jump them back together.',
      steps: ['Stand with your feet together and your arms at your sides.', 'Jump your feet out to about twice shoulder-width while swinging your arms out and up overhead.', 'Jump your feet back together as your arms come back down to your sides.', 'Keep a steady rhythm and land softly on the balls of your feet.', 'Continue for the time on your plan.'],
      breathe: 'Breathe steadily in rhythm.', load: 'Keep each set short. If jumping hurts your joints, step one foot out at a time instead.',
      i: { set: ['A clear floor, shoes with some cushioning.'], steps: ['Jump the feet apart as the arms go overhead.', 'Jump them back together.'], cues: ['Land softly', 'Steady rhythm', 'Arms overhead'] },
      a: { pos: 'Tall posture with the ribs stacked over the pelvis; a soft landing through the forefoot with the heels touching down.', path: 'Hip abduction with shoulder abduction; a quick, light rhythm.', prog: 'Increase the time or the pace, or use a step-out version for lower impact.' },
      mist: [['Landing hard on the heels', 'The joints take the impact.', 'Land softly on the balls of your feet.']], stop: ['Pain in the knee, ankle, hip or shin.'] } });
  X('jump', 'bw', 'Tuck Jump', 'tuck', { aka: ['Tuck jump', 'Tuck Jumps', 'Knee Tuck Jump'], t: 2, r: '5-10', k: 'K2 A2 L1', motion: 'jump',
    ov: { own: 1,
      idea: 'A tuck jump is a vertical jump where you pull your knees up toward your chest in the air. It builds explosive power in the legs and trains you to land softly.',
      steps: ['Stand with your feet about shoulder-width apart and your arms at your sides.', 'Dip into a quarter squat and swing your arms back.', 'Explode upward, swinging your arms forward, and pull your knees up toward your chest at the top.', 'Land softly on the balls of your feet with your knees and hips bent.', 'Reset for a second and repeat. Do not do more reps in a row than you can do with good landings.'],
      breathe: 'Breathe out as you jump and breathe in as you land.', load: 'Do a short set of jumps, with a rest between sets. Stop when your landings become heavy.',
      i: { set: ['A firm, non-slip surface and clear space overhead.'], steps: ['Dip and jump.', 'Pull the knees up at the top.', 'Land softly.'], cues: ['Explode', 'Knees to chest', 'Soft landing'] },
      a: { pos: 'A quarter squat loading position with the arms back.', path: 'Triple extension, then a rapid hip and knee flexion at the peak; the landing is a controlled eccentric through the hips, knees and ankles.', prog: 'Increase the jump height, or chain a few jumps with short ground contact times.' },
      mist: [['Landing with stiff legs', 'The knees and back take the shock.', 'Land with your hips and knees bending.'], ['Doing it when tired', 'The landing gets sloppy.', 'Stop when your jumps get lower.']], stop: ['Pain in the knee, hip, ankle or the Achilles tendon.'] } });
  X('jump', 'bw', 'In-and-Out Squat Jumps', 'inout', { aka: ['In And Out Squat Jumps', 'In-and-out squat jumps', 'In and Out Jump Squat'], t: 2, r: '8-15', k: 'K2 A2', motion: 'jump',
    ov: { own: 1,
      idea: 'In-and-out squat jumps are squat jumps where your feet land wide and then jump back in. They build leg power and work the inner and outer thighs and glutes.',
      steps: ['Stand with your feet together and drop into a half squat, with your hands in front of your chest.', 'Jump up and land with your feet wide (about twice shoulder-width) and your knees bent, in a squat.', 'Jump again and bring your feet back together, landing in a squat.', 'Keep your chest up and your landings soft, and keep going in and out.', 'Do the reps or time on your plan.'],
      breathe: 'Breathe steadily in rhythm with the jumps.', load: 'Do a steady set of jumps. Stop when your landings become heavy or loud.',
      i: { set: ['A clear, firm, non-slip floor.'], steps: ['Jump the feet wide into a squat.', 'Jump them back together and repeat.'], cues: ['Soft landings', 'Chest up', 'Knees over toes'] },
      a: { pos: 'A half squat with the pelvis back and the chest up.', path: 'Alternating wide and narrow landings load the adductors and the glute medius in turn; the landings are eccentric.', prog: 'Add speed or a deeper squat.' },
      mist: [['Letting the knees cave in on landing', 'The knee twists.', 'Keep your knees in line with your toes.']], stop: ['Pain in the knee, hip or ankle.'] } });
  X('jump', 'bw', 'Frog Jump', 'broad', { aka: ['Frog jump'], t: 2, r: '5-8' });

  // ---- cardio sessions (the names the weekly plans use)
  A('walk', 'none', 'Brisk Walk', '', { aka: ['Brisk walk', 'Brisk Walking', 'Walk', 'Walking'] });
  A('walk', 'none', 'Easy Walk', 'easy', { aka: ['Easy walk', 'Easy Walking'] });
  A('run', 'none', 'Easy Run', '', { aka: ['Easy run', 'Jog', 'Jogging', 'Run', 'Running'] });
  A('run', 'none', 'Long Run', 'long', { aka: ['Long run'] });
  A('run', 'none', 'Quality Run (tempo)', 'tempo', { aka: ['Tempo Run', 'Quality Run', 'Tempo run'] });
  A('bike', 'none', 'Cycling (easy)', '', { aka: ['Cycling', 'Easy Cycling', 'Bike Ride', 'Cycling easy'] });
  A('rowing', 'none', 'Rowing (steady)', '', { aka: ['Rowing', 'Steady Rowing', 'Rowing Machine'] });
  A('hiit', 'none', 'HIIT', '', { aka: ['Intervals (HIIT)', 'Intervals', 'HIIT Intervals', 'High-Intensity Intervals'] });
  A('hiit', 'none', 'HIIT Bike Intervals', 'bike', { aka: ['HIIT bike intervals'] });
  A('hiit', 'none', 'HIIT Row Intervals', 'rowing', { aka: ['HIIT row intervals'] });
  A('hiit', 'none', 'HIIT Run Intervals', 'run', { aka: ['HIIT run intervals'] });
  A('hiit', 'none', 'HIIT Brisk-Walk Intervals', 'walk', { aka: ['HIIT brisk-walk intervals', 'HIIT Walk Intervals'] });

  C.finish();
})(typeof window !== 'undefined' ? window : globalThis);
