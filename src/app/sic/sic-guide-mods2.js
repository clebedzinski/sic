/* ============================================================================================
   SIC exercise guides - VARIATIONS, part 2 (v0.8.0): the labels and short lines for the variations used by the extra exercises.
   An exercise that has its own full text (ov.own) only uses the label from here. Where a word means something different in different families, the text sits under `by`.
   M(id, label, beginner[], intermediate[], advanced[], extra)
   ============================================================================================ */
(function (root) {
  'use strict';
  var G = root.SICGUIDE, V = G.variation;
  function M(id, n, b, i, a, x) {
    var o = { n: n }, k;
    if (b && b.length) o.b = b;
    if (i && i.length) o.i = i;
    if (a && a.length) o.a = a;
    if (x) for (k in x) o[k] = x[k];
    return V(id, o);
  }

  // ------------------------------------------------------------------ position and setup changes
  M('box', 'Using a box', ['A sturdy box or bench sets how low you go. Touch it lightly, stay tight, and do not drop onto it or sit down and relax.'], ['Pick a box height that lets your thighs reach about level with the floor. Pause on the box with your trunk still tight, then stand up without rocking.'], ['A box gives a consistent depth and lets you train from a dead stop: stay braced on the box and drive up without a bounce.']);
  M('bstance', 'Staggered (B) stance', ['One foot is a half step behind the other and only helps with balance. Keep most of your weight on the front foot.'], ['Keep the back foot light, with only the toes touching, and push mainly through the front foot. Do all the reps on one side and then switch.'], ['The back foot is a kickstand: it shifts the work to the front leg and changes how the hip and knee share the load. Match reps on both sides.']);
  M('heelup', 'Heels raised', ['A small wedge or plate under your heels lets your knees move forward more. Keep your toes on the floor.'], ['A raised heel lets the knees travel forward while the torso stays more upright, which puts more work on the quads.'], ['Heel elevation reduces the ankle mobility needed and shifts the demand toward the knee; use it when your ankles limit your depth.']);
  M('sumo', 'Wide stance (sumo)', ['Your feet are wide apart and your toes point out. Keep your knees pointing the same way as your toes.'], ['A wide stance shortens the range of motion and shifts more work to the hips and inner thighs. Push your knees out over your toes.'], ['The stance width and toe angle should match your hip structure; the wide stance reduces the forward lean and the distance the weight travels.']);
  M('reversehack', 'Facing the pad', ['You face the backrest instead of leaning back on it, which moves more of the work to your glutes and hamstrings.']);
  M('sissy', 'Sissy squat', ['You lean back as your knees travel forward.']);
  M('skater', 'Skater style', ['You balance on one leg and reach the other leg behind you, lowering until your back knee just touches the floor.']);
  M('march', 'With a march', ['While you hold the position, lift one foot slightly off the floor and then switch.']);
  M('broad', 'Forward jump', ['Jump forward instead of straight up, and land in the same position as you started.']);
  M('deficit', 'From a small step (deficit)', ['The front foot is on a low step, so your knee can travel lower than usual. Start with a very low step.'], ['A low step makes the range of motion longer at the front hip and knee. Add height gradually.'], ['A deficit increases the hip and knee flexion needed at the bottom; progress the height only as far as you can control the bottom position.']);
  M('curtsy', 'Curtsy (cross behind)', ['You step back and across behind your standing leg, as if you were curtsying, and sink down with your hips facing forward.'], ['Keep the front knee in line with the toes and the hips square. The step behind and across loads the outer hip.'], ['The cross-behind step increases hip adduction at the front leg, which raises glute medius and adductor demand.']);
  M('slide', 'On sliders', ['A slider under your foot or hand glides on the floor, so move slowly and keep the sliding side light.'], ['Keep most of your weight on the fixed side. Control both the slide out and the pull in.'], ['The slider adds an eccentric lever; progress by sliding further and slowing the return.']);
  M('kneeling', 'From a kneeling start', ['You start on one knee on a pad and slide the front foot forward into the lunge, then pull yourself back.']);
  M('duck', 'Low walking', ['You stay low and walk without standing up between steps.']);
  M('cossack', 'Side-to-side squat', ['You sit deep on one leg while the other leg stays straight to the side.']);
  M('high', 'Higher', ['Use a higher box or step so your hip has to work through a bigger range. Hold a rail or wall for balance if needed.'], ['A higher step moves more of the work to the glutes. Keep the pelvis level.'], ['A higher step increases the hip flexion at the bottom and the glute demand; choose a height where you can keep the pelvis level.']);
  M('glute', 'Glute focus', ['Lean your trunk forward slightly and use a higher step so the hip does more of the work.']);
  M('down', 'Lowering only', ['You slowly lower yourself with one leg and tap the floor.']);
  M('goodmorning', 'Good morning', ['The bar rests on your upper back and you hinge forward with a flat back, then stand up. Use a light weight; the bar is far from your hips.']);
  M('stiff', 'Nearly straight legs', ['Keep your knees only slightly bent (less than for a Romanian deadlift) and push your hips back. Stop when your hamstrings are fully stretched.'], ['Keep the knees nearly straight and the bar close; stop when the back would round.'], ['The straighter knees put the hamstrings at a long muscle length. The range ends where the pelvis stops tilting, not at the floor.']);
  M('rack', 'From a rack', ['The bar starts on the safety pins or supports of a rack, at about knee height, so the range is shorter.'], ['A shorter range lets you work the top of the lift with more weight. Reset on the pins after every rep.'], ['Pulling from pins removes the first part of the lift, so the upper back and the lockout are loaded harder.'], { by: { carry: { n: 'Rack position', b: ['Hold the weight in the "rack" position, at your shoulder with your elbow tucked against your ribs.'], i: ['Keep the elbow tucked and the trunk tall; the bell should not pull you sideways.'], a: ['The rack position loads the trunk anteriorly and, with one bell, laterally; keep the ribs down and the shoulder packed.'] } } });
  M('kickstand', 'Kickstand', ['The back foot is only touching the floor with its toes, so most of the weight stays on the front leg.'], ['The back foot is a kickstand: it helps with balance and takes almost no weight.'], ['The kickstand stance biases the hinge to the front leg while allowing a bit of balance help; keep the pelvis square.'], { one: true });
  M('frog', 'Frog position', ['Your feet are together and your knees are out to the sides, like a frog.']);
  M('spread', 'Legs wide', ['Keep your legs wide and straight to bring the outer hips into the work.']);
  M('bentleg', 'Bent legs', ['Bend the knees slightly and turn the toes out to move the work from the hamstrings to the glutes.']);
  M('prisoner', 'Hands behind the head', ['Lace your hands behind your head, so your arms add no help and the lift is all back and hips.'], null, null, { one: true });
  M('kick', 'With a leg kick', ['At the top of the bridge, extend one leg and kick it up a little, keeping your hips level, then lower and switch.']);
  M('curl', 'With a leg curl', ['At the top, pull your heels toward your hips (bend your knees) and then push them out again while your hips stay high.']);
  M('swing', 'Swinging the leg', ['Move the leg back in a small, controlled swing and squeeze the glute at the end.']);
  M('pulse', 'Small pulses', ['Move only through a small range at the end of the lift, and pulse there while you squeeze.']);
  M('hydrant', 'Fire hydrant', ['From hands and knees, lift one bent knee out to the side.']);
  M('clam', 'Clamshell', ['Lying on your side with bent knees, keep your feet together and open the top knee.']);
  M('sidelying', 'Lying on your side', ['You lie on your side and lift the top (or bottom) leg without rolling your hips.']);
  M('sideraise', 'Side-lying hip raise', ['Lying on your side, lift your hips into a side bridge.']);
  M('abduct', 'With a leg lift', ['Lift your top leg while holding the side position.']);
  M('fig4', 'Figure-4 position', ['Cross one ankle over the other knee to make a 4, then lift.']);
  M('squeeze', 'Squeeze only', ['This is a hold: squeeze your glutes as hard as you can without moving.']);
  M('hike', 'Hip hike', ['Tilt one hip up and down without moving your legs.']);
  M('med', 'Gluteus medius focus', ['Cross one ankle over the opposite knee so that the outer hip works more.'], null, null, { by: { vup: { n: 'With a medicine ball', b: ['Hold a medicine ball (or a light weight) between your hands or against your chest.'], i: ['Keep the ball in line with your chest.'], a: ['The ball adds a load at the end of the lever; keep the ribs down.'] } } });
  M('copenhagen', 'Copenhagen', ['The top leg rests on a bench while you hold a side plank.']);
  M('flexed', 'Bent at the hips', ['A little bend at the hips makes the lever shorter and the exercise easier.']);
  M('reversenordic', 'Reverse Nordic', ['You kneel and lean back from the knees.']);
  M('short', 'Short', ['This is the short or easier version.'], null, null, { by: {
    legext: { n: 'Short arc', b: ['Work only through the last half of the movement, from about halfway to straight, with a firm squeeze at the top.'], i: ['Keep the movement small and smooth, and hold the squeeze at the top for a second.'], a: ['The short arc keeps the quads working at a short muscle length, where the machine\'s lever gives the most resistance.'] },
    triext: { n: 'Short lever', b: ['Stand closer to the table (a steeper body angle) so that your body weight is lighter on the arms.'], i: ['Walk your feet back a little at a time to make it harder.'], a: ['The lever length is set by the body angle: shorter lever, lower torque at the elbow.'] },
    curl: { n: 'Short lever', b: ['Bend your knees and keep your feet close to the bar so that the exercise is easier.'], i: ['Keep the body in a line from the knees to the head and curl with your elbows only.'], a: ['A shorter body lever lowers the torque at the elbow; extend the legs gradually.'] } } });
  M('elevated', 'On a step', ['The balls of your feet are on the edge of a step, so your heels can drop below it for a deeper stretch.']);
  M('squat', 'In a deep squat', ['Hold a deep squat and raise and lower your heels.']);
  M('eversion', 'Foot eversion', ['Turn the sole of the foot outward against a band.']);
  M('inversion', 'Foot inversion', ['Turn the sole of the foot inward, slowly.']);

  // ------------------------------------------------------------------ grips, benches, angles
  M('decline', 'On a decline bench', ['A decline bench slopes down toward your head, so you press slightly toward your feet. It works the lower part of the chest. Hook your feet under the pads, and use a spotter with heavy weights.'], ['Set the bench at a modest slope (15 to 30 degrees). Lower the weight to the lower chest and keep your shoulder blades pulled together.'], ['A decline shortens the range of motion and favours the sternal head and lower fibres of the pecs; secure your feet, and be careful with bailing out under a heavy bar.']);
  M('varied', 'Rotating grip', ['You rotate the weights as you move instead of keeping the same hand position.'], ['Rotate smoothly through the middle of the lift, not at the very bottom.'], ['The rotation changes where the shoulder rotators and the muscle fibres work; keep the same path and tempo.'], { by: {
    hpress: { n: 'Rotating grip', b: ['Begin with your palms facing your feet at the bottom of the press, then turn the weights as they rise so that your palms end up facing each other at the top.'], i: ['Rotate smoothly on the way up and back on the way down.'], a: ['The neutral grip at the top lets the shoulder settle into a comfortable position at lockout.'] },
    fly: { n: 'Rotating grip', b: ['Begin with your palms facing forward at the bottom, then turn your wrists as the weights rise so that your palms end up facing each other at the top.'], i: ['Turn smoothly through the lift.'], a: ['The rotation lets the elbows stay slightly bent and the hands finish together.'] },
    frontraise: { n: 'Rotating grip', b: ['Start with your palms facing each other (thumbs forward) and rotate the dumbbells through a quarter turn as you lift, so that your palms face down at the top.'], i: ['Turn the dumbbell smoothly through 90 degrees.'], a: ['The rotation changes the pull on the front and side delts; keep the shoulders low.'] },
    vpress: { n: 'Rotating grip', b: ['Begin with your palms facing you, then turn the weights as you press so that the palms face each other at mid-height and face forward at the top.'], i: ['The turn happens through the middle of the press.'], a: ['Three hand positions in one rep: palms back, neutral, palms forward.'] } } });
  M('reversegrip', 'Reverse (underhand) grip', ['Your palms face you instead of away from you. It works different parts of the muscle and needs more care for your wrists.'], ['Keep your wrists straight and your elbows close to your body.'], ['The underhand grip shifts the load to the upper chest or the other triceps heads, and the wrists take more strain; use less weight than usual.']);
  M('knees', 'From your knees', ['Put your knees on the floor instead of your toes, which shortens the lever and makes the exercise easier.']);
  M('wallpush', 'Against a wall', ['This is the easiest push-up. The closer your feet are to the wall, the easier it is.'], ['Step your feet back a little to make it harder.'], ['The wall angle sets the load; use it for high-rep work or to learn the shoulder blade movement.']);
  M('inclinepush', 'Hands raised', ['The higher the surface, the easier it is. Keep your body in a straight line from your head to your heels.'], ['Lower the surface over time until you can do a floor push-up.'], ['The incline sets the percentage of body weight you push; progress by lowering the surface in small steps.']);
  M('unstable', 'On an unstable surface', ['The ball or board moves under you, so your trunk and small stabilising muscles work to keep you steady. Use a smaller range and go slowly.'], ['Keep your hips and shoulders in line and move slowly.'], ['Instability lowers the load you can use; use it for control, not for heavy work.']);
  M('archer', 'Archer', ['One arm does most of the work while the other stays straight and helps only a little. Shift toward the working arm and switch sides.'], ['Keep the straight arm light on the floor and the hips square. Alternate sides.'], ['The working arm takes most of the load and the straight arm acts as a lever; use it to build toward one-arm work and keep the trunk from rotating.']);
  M('pseudo', 'Pseudo planche', ['Put your hands near your hips with your fingers pointing back or out, and lean far forward over them. This works the front of the shoulders and the upper chest more.']);
  M('onearm', 'One arm', ['You do the exercise with one arm. It is much harder than the two-arm version, so make sure you can do the easier version for several clean reps first.'], ['Keep your hips and shoulders square and your trunk tight so that you do not twist or lean.'], ['Resist rotation with the abs and hips; match the reps and tempo on both sides, starting with the weaker side.'], { one: true });
  M('push', 'Push', ['This is the pressing version.']);
  M('sidetoside', 'Side to side', ['You shift your weight to one side as you go down, then to the other, so one arm or side works more at a time.'], ['Shift smoothly and keep the trunk from twisting.'], ['The loaded side takes about two thirds of the load; resist lateral and rotational motion with the trunk.']);
  M('hindu', 'Hindu', ['A flowing push-up that swoops forward and down and up into an arch.']);
  M('pushback', 'Push-back', ['A push-up and pike mix that pushes your body up and back.']);
  M('handstand', 'Handstand', ['You work upside down against a wall.']);
  M('hold', 'Hold', ['This is a static hold, not a repeated movement.']);
  M('frogstand', 'Frog stand', ['You balance on your hands with your knees on your upper arms.']);
  M('planche', 'Planche', ['You hold your body off the floor on straight arms.']);
  M('behind', 'Behind the back', ['The bar is held behind your thighs with your palms facing back.']);
  M('behindneck', 'Behind the neck', ['The bar goes behind your head instead of in front. This needs good shoulder mobility and is harder on the shoulders than the front version, so go light and slow.'], ['Only go as far as your shoulders let you without pushing your head forward; stop if you feel pinching.'], ['Behind the neck puts the shoulder in extreme external rotation and abduction; use it only with demonstrated mobility, light loads and a controlled tempo.']);
  M('inclinebench', 'On an incline bench', ['Lie on your side or chest-down on an incline bench, so your torso is supported and you cannot swing.']);
  M('scap', 'Shoulder blades only', ['Only your shoulder blades move. Your arms stay straight.']);
  M('corner', 'In a corner', ['Face the corner of two walls with your hands on them.']);
  M('rear', 'From behind', ['The support is behind you.']);
  M('retract', 'Squeezing back', ['Pull the shoulder blades back and together.']);
  M('table', 'On a table', ['You lean onto a sturdy table, rail or bar with your hands on its edge, and use your body weight as the load.']);
  M('wristcurl', 'Wrist curl (palms up)', ['Rest your forearms on a bench or your thighs with your palms up and let the weight roll toward your fingers, then curl it back up by closing your fingers and bending your wrists.'], ['Use a light weight and a full range; go slowly.'], ['Training both wrist flexion and the finger flexors works the forearm. Control the lowering.']);
  M('wristext', 'Reverse wrist curl (palms down)', ['Rest your forearms on a bench or your thighs with your palms down. Lower the weight by bending your wrists and then lift it back up. Use a lighter weight than for a normal wrist curl.'], ['The forearm extensors are small, so use a light weight.'], ['The extensors work as stabilisers in many lifts; train them for balance with the flexors.']);
  M('roller', 'Wrist roller', ['You wind a weight up on a rope by turning a bar.']);
  M('concentration', 'Concentration', ['Sit and rest your upper arm against your inner thigh so that it cannot move, then curl.']);
  M('invert', 'Inverted (under a bar)', ['You hang under a low bar with your body in a line, and curl yourself up by bending your elbows.'], ['A straighter body is harder.'], ['The lever is set by body angle and leg position.'], { by: { curl: { n: 'Inverted, long lever', b: ['A straighter body (feet further away) makes the lever longer and the exercise harder.'] } } });
  M('external', 'External rotation', ['Rotate your forearm outward, away from your body, while your elbow stays against your side.']);
  M('internal', 'Internal rotation', ['Rotate your forearm inward, across your body, while your elbow stays against your side.']);
  M('reclined', 'Reclined', ['Lie on an incline bench for support.']);
  M('ytwl', 'Y, T, W and L raises', ['Raise your arms in the shapes of the letters Y, T, W and L.']);

  // ------------------------------------------------------------------ pull-up family and friends
  M('legassist', 'With a leg helping', ['One foot rests on a chair under the bar and gives you a little push. Use the leg only as much as you need.']);
  M('eccentric', 'Lowering only (negative)', ['You do only the slow lowering part.'], ['Control the lowering for 3 to 5 seconds.'], ['A slow eccentric is a strong stimulus; use it when you cannot do full reps yet.'], { by: { snatch: { n: 'Snatch to eccentric press', b: ['After the snatch, lower the bell slowly to the rack and let it drop into the next swing, as a slow "press down".'] } } });
  M('sternum', 'To the chest', ['Pull the bar to the level of your breastbone, with your elbows close to your body.']);
  M('belly', 'To the belly button', ['Pull even higher, so that the bar reaches your belly button.']);
  M('half', 'Half range', ['You do only half the range of motion (the top half).']);
  M('jackknife', 'Jackknife', ['The legs help from a raised support, or the body folds at the hips.']);
  M('kip', 'Kip-up', ['You go from lying on your back to standing in one movement.']);
  M('musclejump', 'Jumping into the muscle-up', ['You skip the pull by jumping, so that you can practise the turnover over the bar or rings.']);
  M('muscle', 'Muscle', ['This is the skill version.'], null, null, { by: { snatch: { n: 'Muscle snatch', b: ['Pull the bar from the hips to overhead without re-bending your knees. Pull high and fast and turn your elbows over at the top.'] } } });
  M('renegade', 'Renegade', ['You row from a push-up position.']);

  // ------------------------------------------------------------------ core
  M('oblique', 'Oblique emphasis', ['Curl your ribs toward one hip, or toward the side, instead of straight up, so that the side abs do more of the work.'], ['Think of bringing your ribs toward your hip on one side. Use a small, controlled range.'], ['Combine trunk flexion with lateral flexion or rotation toward the working side; keep the pelvis still.']);
  M('kneesbent', 'Knees bent', ['Bend your knees and secure your feet. This takes some of the work off the hip flexors.']);
  M('toetouch', 'Reaching to the toes', ['At the top, reach your hands toward your toes.']);
  M('onelegged', 'One leg at a time', ['One leg lifts at a time while the other stays down or lifted.']);
  M('seatedknee', 'Seated knee-up', ['Sit on a bench and pull your knees up toward your chest.']);
  M('ball', 'On a stability ball', ['The ball moves, so go slowly and keep your abs tight.']);
  M('wheel', 'With an ab wheel', ['A wheel rolls out in front of you.']);
  M('saw', 'Sawing', ['You rock your body back and forth.']);
  M('oneleg', 'One leg', ['One foot is lifted off the floor.']);
  M('twopoint', 'Two-point', ['Opposite arm and leg are lifted.']);
  M('longlever', 'Long lever', ['The elbows are forward of the shoulders.']);
  M('broom', 'With a broomstick', ['A broomstick rests across the back of your shoulders.']);
  M('maxtension', 'Maximum tension', ['Squeeze every muscle as hard as you can and hold for a short time.']);
  M('climber', 'Mountain climber', ['A running motion in a push-up position.']);
  M('bear', 'Bear crawl', ['Crawling on hands and feet.']);
  M('dragon', 'Dragon flag', ['A very hard bench exercise for the whole trunk.']);
  M('negative', 'Lowering only', ['You do only the slow lowering part.']);
  M('flag', 'Human flag', ['You hold your body out sideways from a pole.']);
  M('wiper', 'Windshield wiper', ['Legs sweep from side to side.']);
  M('vacuum', 'Vacuum', ['You pull your belly in and hold.']);
  M('hollow', 'Hollow', ['A hollow-body hold.']);
  M('lsit', 'L-sit', ['A seated hold on your hands.']);
  M('vsit', 'V-sit', ['A balanced hold on your sit bones.']);
  M('isohold', 'Isometric hold', ['You press against your own hand without moving.']);
  M('bridge', 'Bridge', ['An arched hold.'], null, null, { by: { hpress: { n: 'Bridge floor press', b: ['Lift your hips into a glute bridge, hold them up and press.'] } } });
  M('hover', 'Hover', ['A face-down hold with your chest, arms and legs lifted.']);
  M('pressup', 'Press-up', ['Lift your chest by pressing through your hands with your hips on the floor.']);
  M('ghr', 'Glute-ham raise bench', ['A special bench holds your feet and supports your thighs.']);
  M('reversehyper', 'Reverse hyper', ['You lift your legs behind you while your upper body is supported.']);
  M('armbar', 'Arm bar', ['A slow floor drill with a kettlebell held straight above you.']);

  // ------------------------------------------------------------------ kettlebells, power and weights
  M('double', 'Two kettlebells', ['You hold one kettlebell in each hand. Start lighter than you would with one, because you must control both at once.'], ['Keep the two bells in time with each other and equal in weight.'], ['Two bells double the load and remove the one-sided lean; keep them moving in sync.']);
  M('deadstop', 'Dead stop', ['Every rep starts and stops with the weight on the floor.']);
  M('bottomup', 'Bottom-up (upside down)', ['You hold the kettlebell upside down, with the handle in your fist and the bell above it. The bell wobbles if your wrist or shoulder moves, so go light and slow.'], ['Keep your wrist straight and the forearm vertical; squeeze the handle.'], ['The bottom-up grip makes the bell an unstable load: it trains the grip and the rotator cuff to stay steady, and it tells you right away when you lose position.']);
  M('trex', 'T. rex', ['A swing with the elbow bent to 90 degrees.']);
  M('hang', 'From the hang', ['The bar starts at your thighs instead of on the floor, so it is a shorter lift.']);
  M('power', 'Power version', ['You catch the bar above parallel, in a partial squat, instead of dropping into a full squat. It needs more speed and less mobility.']);
  M('jerk', 'Jerk', ['You dip, drive and drop under the bar to catch it overhead.']);
  M('seesaw', 'See-saw', ['One bell goes up as the other comes down.']);
  M('sots', 'Sots (from the bottom of a squat)', ['You press from the bottom of a deep squat and stay there.']);
  M('suitcase', 'Suitcase', ['One weight in one hand, at your side.'], null, null, { one: true });
  M('plus', 'Plus a press', ['A press is added.']);
  M('press', 'Press', ['A press is added.']);
  M('sandbag', 'With a sandbag', ['A heavy, soft, shifting weight is carried on the shoulder or in the arms.']);
  M('shoe', 'With a shoe', ['A shoe is balanced on your fist as the weight.']);
  M('naked', 'No weight', ['You do it with no weight, with a fist held up.']);
  M('straightlegs', 'Straight legs', ['Your legs are straight, with the feet on the floor. This works the trunk more and is harder.']);
  M('tuck', 'Tuck', ['You pull your knees toward your chest.']);
  M('inout', 'In and out', ['Your feet jump wide, then together.']);
  M('jacks', 'Jumping jacks', ['Feet and arms open and close.']);
  M('straight', 'Straight legs', ['Keep your legs straight.']);
  M('twist', 'With a twist', ['Add a turn of your upper body (or your legs) toward one side, then alternate sides, so that the side abs join in.'], ['Turn from the trunk and not from the arms.'], ['Rotation adds oblique demand; keep the pelvis still.']);
  M('partner', 'With a partner', ['A partner holds you steady or adds resistance. Tell them exactly what you need, and stop if you are unsure.']);
  M('sheet', 'With a sheet or towel', ['A bedsheet or a strong towel takes the place of the equipment: loop it over a bar or a beam, or wedge it in a door, hold the ends and use your body weight as the load. Check the anchor and the cloth before every set.'], ['Wrap the cloth around your hands to secure it. Step your feet closer to make the exercise easier, or further to make it harder.'], ['A sheet is a closed-chain setup with a free-sliding grip, so the grip and the stabilisers work harder than with a fixed bar.']);

  // ------------------------------------------------------------------ cardio sessions
  M('easy', 'Easy', ['Keep the effort easy: you can talk in full sentences.']);
  M('tempo', 'Tempo (comfortably hard)', ['Run at a "comfortably hard" pace where you can say only a few words at a time. Warm up first and cool down after.']);
  M('bike', 'On a bike', ['Do the hard efforts on a bike.']);
  M('rowing', 'On a rower', ['Do the hard efforts on a rowing machine.']);
  M('run', 'Running', ['Do the hard efforts running.']);

  // ------------------------------------------------------------------ words that mean different things in different families

  M('revcross', 'Reverse crossover', ['Set both pulleys high, take the opposite handles in each hand, cross your arms in front of you, and sweep your arms out and back until they are in line with your shoulders. This works the backs of your shoulders.'], ['Keep a slight bend in the elbows and lead with the backs of your hands.'], ['Keep the shoulder blades from over-retracting so that the rear delts, not the mid-back, stay the focus.']);
  G.MOD.rope.by = { crunch: { n: 'Rope', b: ['Hold the ends of a rope on either side of your head and crunch down and to one side, curling your ribs toward your hip.'] }, pushdown: G.MOD.rope.by && G.MOD.rope.by.pushdown };
  G.MOD.chin.by = { pulldown: { b: ['Your hands are about shoulder-width apart and your palms face you. This grip uses the biceps more than a wide overhand grip does.'] }, invrow: { b: ['Your palms face you. This brings the biceps and the lower part of the lats into the row.'] } };
  G.MOD.feetup.by = {
    bridge: { n: 'Feet raised', b: ['Put your heels on a bench or a low box and lift your hips from there. The raised feet make the range longer and the exercise harder.'], i: ['Keep your hips level and press through your heels.'], a: ['A raised foot increases the range of hip extension and the hamstring contribution.'] },
    hipthrust: { n: 'Shoulders and feet raised', b: ['Put your shoulders on one bench and your feet on another so that your hips can drop lower than the benches, which gives a longer range.'], i: ['Keep your ribs down and stop the thrust at a straight line from knees to shoulders.'], a: ['The extra range loads the glutes at a longer length; keep the pelvis tilted back at the top.'] },
    invrow: { n: 'Feet raised', b: ['Put your feet on a low box or bench. The more horizontal your body, the harder the row.'], i: ['Keep your body in a straight line and pull your chest to the bar.'], a: ['Raising the feet shifts the body toward horizontal and increases the load on the lats and mid-back.'] },
    plank: { n: 'Feet raised', b: ['Put your feet on a bench, so that more of your weight is on your arms and shoulders.'] } };
  G.MOD.close.by.pushup = { b: ['Put your hands closer together, under your chest, and keep your elbows close to your sides. This works the triceps more.'] };
  G.MOD.close.by.pullup = { b: ['Hold the bar with your hands closer than your shoulders. This is usually a little harder on the wrists and works the biceps more.'] };
  G.MOD.wide.by.pushup = { b: ['Put your hands wider than your shoulders. This works the chest more and the triceps less. Do not let your elbows flare out past 45 degrees from your body.'] };
  G.MOD.wide.by.pullup = { b: ['Hold the bar with your hands well wider than your shoulders. It is harder than a normal pull-up and works the outer lats; use a smaller range if your shoulders object.'] };
  M('long', 'Long', ['This is the longer version.']);
  G.MOD.long.by = {};
  G.MOD.long.by.lunge = { n: 'Long step', b: ['Step farther forward than for a normal lunge, so that your front shin stays near vertical.'], i: ['A long step shifts more of the work to the glutes and hamstrings of the front leg.'], a: ['A long step reduces the forward knee travel and increases the hip demand.'] };
  G.MOD.long.by.curl = { n: 'Long lever', b: ['A straighter body (feet further out) makes the lever longer and the exercise harder.'] };
  G.MOD.long.by.run = { n: 'Long run', b: ['A long run is the longest session of your week, done slowly and steadily. Add a few minutes over the weeks, not a lot at once.'] };
  G.MOD.walk.by = G.MOD.walk.by || {};
  G.MOD.walk.by.hiit = { n: 'Brisk-walk intervals', b: ['Do the hard efforts as fast walking (uphill if you can), then walk easily to recover.'], i: ['Walk fast enough that you could not talk comfortably during the efforts.'], a: ['Use a hill or an incline for the hard efforts when you want a low-impact way to reach a high effort.'] };

  // ------------------------------------------------------------------ variations that change the starting position: they swap the matching words of the shared text (see rewrite() in sic-guide.js)
  var PU_S1 = 'Get into a high plank: hands on the floor a little wider than your shoulders and slightly in front of them, arms straight, body in one straight line from your head to your heels.';
  var PU_LOOK = 'look at the floor a little in front of your hands';
  var PU_SET = 'Hands just wider than the shoulders, fingers spread, index fingers pointing forward; the hands are under the shoulders or slightly lower.';
  var PU_LOAD = 'If a full push-up is too hard, put your hands on a bench or a wall, or go down on your knees, and build up to clean reps. If it is too easy, slow down, put your feet up or add weight.';
  var PU_FEEL = 'make the push-up easier (hands on a bench) or stop earlier';
  var PU_NEED = 'Nothing but your body and a little floor space. A mat or towel is nice for anything done on the floor.';
  var PU_HANDS = 'a little wider than your shoulders and slightly in front of them';
  function sub(id, fam, list) { var m = G.MOD[id]; if (!m) return; if (fam) { m.by = m.by || {}; m.by[fam] = m.by[fam] || {}; m.by[fam].sub = list; } else m.sub = list; }

  sub('wallpush', 'pushup', [
    [PU_NEED, 'A sturdy wall and a little clear floor in front of it.'],
    [PU_S1, 'Stand about an arm and a half from a wall with your feet together. Put your hands flat on the wall at shoulder height, a little wider than your shoulders, with your arms straight and your body in one straight line from your head to your heels.'],
    [PU_LOOK, 'keep your neck long and your head in line with your spine'],
    ['lower your chest toward the floor', 'lean your chest toward the wall'],
    ['Go down until your chest is a fist-width above the floor (or until your upper arms are about level with your back).', 'Lean in until your chest is about a fist-width from the wall.'],
    ['Push the floor away', 'Push the wall away'],
    [PU_LOAD, 'Do slow reps. When that feels easy, step your feet back a little, or move your hands to a table or a bench.'],
    [PU_FEEL, 'step your feet in closer or stop earlier'],
    [PU_SET, 'Hands flat on the wall at shoulder height, just wider than the shoulders, fingers spread and pointing up.'],
    ['Stop when the chest is about a fist from the floor, then push the floor away.', 'Stop when the chest is about a fist from the wall, then push the wall away.'],
    ['Lower the chest on a straight line to the floor', 'Lean the chest on a straight line toward the wall'],
    ['Keep the hands under or slightly below the shoulders', 'Keep the hands at shoulder height'],
    ['Progress from incline (hands high) to the floor, then', 'Progress from the wall to a table or bench, then to the floor, then']
  ]);
  sub('inclinepush', 'pushup', [
    [PU_NEED, 'A sturdy bench, table or counter that will not slide, and a little floor space.'],
    [PU_S1, 'Put your hands on the edge of a sturdy bench, table or counter, a little wider than your shoulders, and walk your feet back until your arms are straight and your body is in one straight line from your head to your heels.'],
    [PU_LOOK, 'look at the edge of the surface a little in front of your hands'],
    ['lower your chest toward the floor', 'lower your chest toward the edge'],
    ['Go down until your chest is a fist-width above the floor (or until your upper arms are about level with your back).', 'Go down until your chest is about a fist-width from the edge (or until your upper arms are about level with your back).'],
    ['Push the floor away', 'Push the surface away'],
    [PU_LOAD, 'Do clean reps. The higher the surface, the easier it is. When you can do them all with a straight body, move to a lower surface, and in time to the floor.'],
    [PU_FEEL, 'raise the surface or stop earlier'],
    ['Stop when the chest is about a fist from the floor, then push the floor away.', 'Stop when the chest is about a fist from the edge, then push the surface away.'],
    ['Lower the chest on a straight line to the floor', 'Lower the chest on a straight line toward the edge of the surface']
  ]);
  sub('knees', 'pushup', [
    ['Get into a high plank:', 'Get on your hands and knees, then walk your knees back a little:'],
    ['body in one straight line from your head to your heels', 'body in one straight line from your head to your knees'],
    ['Body in one line from head to heels with the glutes squeezed', 'Body in one line from head to knees with the glutes squeezed'],
    [PU_LOAD, 'Do clean reps. When that feels easy, try some full push-ups from your toes, or finish the set with them.'],
    [PU_FEEL, 'squeeze your glutes harder or stop earlier'],
    ['If it is too easy, slow down, put your feet up or add weight.', 'If it is too easy, slow down and pause at the bottom.']
  ]);
  sub('unstable', 'pushup', [
    [PU_NEED, 'A stability ball (or a balance board) on a non-slip floor, and a little clear space around it.'],
    [PU_S1, 'Get into a high plank with your hands on top of a stability ball, a little wider than your shoulders, your arms straight and your body in one straight line from your head to your heels. Put the ball where it cannot roll away.'],
    [PU_LOOK, 'keep your neck long with your eyes on the floor just beyond the ball'],
    ['lower your chest toward the floor', 'lower your chest toward the ball'],
    ['Go down until your chest is a fist-width above the floor (or until your upper arms are about level with your back).', 'Go down until your chest is a fist-width above the ball (or until your upper arms are about level with your back).'],
    ['Push the floor away', 'Press down into the ball'],
    [PU_LOAD, 'Do slow reps with a small range at first. If the ball wobbles too much, practise with your hands on a bench until you feel steady.'],
    [PU_FEEL, 'make it easier (hands on a bench instead of the ball) or stop earlier'],
    [PU_SET, 'Hands on top of the ball, just wider than the shoulders, fingers spread.'],
    ['Stop when the chest is about a fist from the floor, then push the floor away.', 'Stop when the chest is about a fist from the ball, then press down into it.']
  ]);
  sub('close', 'pushup', [
    [PU_HANDS, 'close together under your chest'],
    [PU_SET, 'Hands close together under the chest, fingers spread, index fingers pointing forward.']
  ]);
  sub('wide', 'pushup', [
    [PU_HANDS, 'well wider than your shoulders'],
    [PU_SET, 'Hands well wider than the shoulders, fingers spread, index fingers pointing forward.']
  ]);
  sub('diamond', 'pushup', [
    [PU_HANDS, 'under your chest, with your thumbs and index fingers touching to make a diamond'],
    [PU_SET, 'Hands under the chest with the thumbs and index fingers touching in a diamond.']
  ]);
  sub('archer', 'pushup', [
    [PU_HANDS, 'about one and a half times as wide as your shoulders'],
    [PU_SET, 'Hands about one and a half times shoulder-width apart, fingers spread and turned slightly out.']
  ]);
  sub('pseudo', 'pushup', [
    [PU_HANDS, 'near your hips with your fingers pointing back or out, and lean far forward over them'],
    [PU_SET, 'Hands beside the lower ribs or hips, fingers pointing back or out, with the shoulders well in front of the hands.']
  ]);
  sub('feetup', 'bridge', [
    [PU_NEED, 'A sturdy bench, box or low chair for your heels, and a little floor space. A mat or towel is nice for anything done on the floor.'],
    ['both feet flat on the floor, about hip-width apart, with your heels roughly a hand-length from your fingertips', 'your heels on a bench or a low box, about hip-width apart'],
    ['Feet flat, hip-width apart, shins close to vertical at the top; heels roughly a hand-length from your fingertips.', 'Heels on a bench or a low box, hip-width apart, shins close to vertical at the top.'],
    ['Push through your whole foot', 'Push through your heels']
  ]);
  // the helping hand, the sheet or the machine depends on the exercise: say what it does, not which kit it is
  G.MOD.assisted.b = ['Something takes part of your body weight so that you can practise the full movement: a machine, a band, a sheet or your other hand, depending on the version. Use less help each week.'];
  G.MOD.assisted.i = ['Choose enough help to do clean reps, with the same range and pace as the unassisted version.'];


  // two kettlebells: the shared kettlebell text is written for one bell, so say once that every step means both bells, and fix the lines that name the hands
  G.MOD.double.b = ['You hold one kettlebell in each hand and move both at once, so wherever the steps say "the kettlebell" or "the bell", do it with both bells together. Start lighter than you would with one, because you must control both at once.'];
  sub('double', null, [
    ['A kettlebell with a smooth handle that is wide enough for your hand.', 'Two kettlebells of the same weight, each with a smooth handle that is wide enough for your hand.'],
    ['hinge and take the handle with both hands', 'hinge and take a handle in each hand'],
    ['Hinge, take the handle with both hands', 'Hinge, take a handle in each hand'],
    ['grip the handle with both hands', 'grip a handle in each hand'],
    ['hinge and take the handle with one hand', 'hinge and take a handle in each hand'],
    ['hold it with both hands by the handle in front of your thighs', 'hold the handles in front of your thighs'],
    ['hinge forward with one hand holding the handle and the other hand on your thigh or a bench', 'hinge forward with a handle in each hand'],
    ['punch your hand (or hands) through to the overhead position', 'punch your hands through to the overhead position'],
    ['Do the same number of reps on each hand.', '']
  ]);
  // one hand on the swing: no second hand on the handle
  sub('one', 'swing', [
    ['hinge and take the handle with both hands', 'hinge and take the handle with one hand'],
    ['Hinge, take the handle with both hands', 'Hinge, take the handle with one hand']
  ]);

})(typeof window !== 'undefined' ? window : globalThis);
