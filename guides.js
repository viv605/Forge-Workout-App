// FORGE Exercise Guides — concise setup, movement and technique cues.
(function(){
  const $=s=>document.querySelector(s);
  const guides={
    "Leg Press":["Sit with your back supported and feet about shoulder-width on the platform.","Lower the platform slowly only as far as you can keep your hips and back supported.","Press smoothly through your feet without snapping your knees straight."],
    "Leg Extension":["Adjust the seat so the machine pivot lines up with your knee.","Straighten your knees smoothly, then pause briefly.","Lower the pad with control; avoid swinging or kicking."],
    "Leg Curl":["Adjust the machine so its pad sits comfortably near your lower legs.","Bend your knees to bring the pad through its comfortable range.","Return slowly without letting the weight stack slam."],
    "Calf Raise":["Stand or sit securely with the balls of your feet supported.","Raise your heels smoothly, keeping your ankles aligned.","Lower your heels slowly through a comfortable range."],
    "Leg Raises":["Lie on your back and gently brace your middle.","Lift your legs only as far as you can keep your lower back comfortable.","Lower slowly; shorten the range if your back arches."],
    "Lat Pulldown":["Set the thigh pad securely and take a comfortable, slightly wider-than-shoulder grip.","Bring the bar toward your upper chest while drawing your elbows down.","Let the bar rise slowly; avoid leaning far back or pulling behind your neck."],
    "Seated Cable Row":["Sit tall with knees softly bent and a secure grip.","Pull the handle toward your torso by moving your elbows back.","Reach forward slowly without rounding or rocking your trunk."],
    "Barbell Curl":["Stand comfortably with the bar held in front of your thighs.","Bend your elbows to curl the bar while keeping upper arms near your sides.","Lower slowly; avoid swinging your body."],
    "Preacher Curl":["Set your upper arms comfortably on the preacher pad.","Curl the handle without lifting your upper arms from the pad.","Lower under control and avoid forcing your elbows straight."],
    "Hammer Curl":["Hold dumbbells by your sides with palms facing inward.","Bend your elbows while keeping wrists neutral.","Lower slowly without swinging."],
    "Wrist Curl":["Rest your forearms securely on a bench or support.","Move your wrists through a small, comfortable range.","Return slowly; keep the movement at the wrists."],
    "Sit-Up":["Lie on your back with knees bent and feet supported comfortably.","Lift your upper body smoothly, keeping your neck relaxed.","Lower with control; use a smaller range if your back feels uncomfortable."],
    "Push-Up Plus":["Start in a stable push-up position or an easier elevated variation.","Keep elbows straight and gently let your shoulder blades move together, then spread apart by pushing the floor away.","Keep your trunk steady and shoulders away from your ears."],
    "Y-T-W":["Use a light, comfortable range with your chest supported or hinge as your coach showed you.","Move your arms slowly into Y, T and W shapes without shrugging.","Return to the start between shapes; keep the neck relaxed."],
    "Dead Bug":["Lie on your back with arms up and knees bent; gently brace your middle.","Slowly extend the opposite arm and leg only as far as you can keep your trunk steady.","Return and alternate sides; make the movement smaller if your back arches."],
    "Bird Dog":["Start on hands and knees with a steady, neutral back.","Reach the opposite arm and leg away from your body without twisting.","Pause briefly, return slowly and alternate sides."],
    "Vertical Jump":["Use the take-off and landing position demonstrated by your coach.","Make a controlled jump with a coordinated arm swing.","Land softly with knees tracking in line with your feet; reset between repetitions."],
    "Lateral Hop":["Start balanced with soft knees and clear space around you.","Hop sideways a manageable distance, keeping your body controlled.","Land softly, regain balance, then repeat or change sides as prescribed."],
    "Bear Crawl":["Start on hands and feet with knees hovering only if comfortable.","Move the opposite hand and foot forward in a slow, coordinated pattern.","Keep hips steady and take short steps; stop if your position becomes uncomfortable."],
    "Side Plank":["Lie on your side with your elbow under your shoulder; bend knees for an easier version.","Lift your hips until your body forms a straight line that feels comfortable.","Breathe steadily, then lower with control and change sides."],
    "Split Squat":["Stand in a staggered stance with feet far enough apart to feel balanced.","Bend both knees and lower your body in a controlled, comfortable range.","Push through your feet to return; keep your front knee tracking with your toes."],
    "Single-Leg Romanian Deadlift":["Stand tall near a support if you need help with balance; soften your standing knee.","Hinge at the hips as the other leg reaches back, keeping hips level.","Return upright smoothly; use a smaller range or support to stay balanced."],
    "Elbow Plank":["Place elbows under shoulders and extend legs, or use knees for an easier version.","Brace gently so your head, trunk and hips stay aligned.","Breathe normally and stop the hold before your position starts to change."],
    "Goblet Squat":["Hold one dumbbell close to your chest and stand with a comfortable stance.","Bend at hips and knees, keeping your whole foot grounded.","Stand smoothly; keep knees tracking in line with your toes."],
    "Squat":["Stand with feet at a comfortable width and toes slightly turned out if natural.","Bend hips and knees while keeping your whole foot grounded.","Stand smoothly without forcing extra depth."],
    "Reverse Lunge":["Stand tall with feet about hip-width apart.","Step one foot back and lower both knees within a comfortable range.","Push through the front foot to return; use support if balance is difficult."],
    "Glute Bridge":["Lie on your back with knees bent and feet planted comfortably.","Lift your hips until your trunk and thighs form a gentle line.","Lower slowly; avoid arching your lower back."],
    "Dumbbell Bench Press":["Lie securely on the bench with feet supported and dumbbells controlled.","Lower the dumbbells toward the sides of your chest with wrists stacked over elbows.","Press smoothly upward without bouncing or forcing your shoulders."],
    "Incline Push-Up":["Place hands on a stable bench or raised surface and set your body in a straight line.","Lower your chest toward the support with elbows at a comfortable angle.","Push away smoothly while keeping your trunk steady."],
    "Romanian Deadlift":["Stand tall with the weight close to your thighs and knees softly bent.","Hinge your hips back, sliding the weight close along your legs while keeping your back neutral.","Stand by bringing your hips forward; stop the descent before your back rounds."],
    "Push-Up":["Set hands just wider than shoulders and keep your body in a steady line; use an elevated surface if needed.","Lower your chest under control with elbows at a comfortable angle.","Push the floor away smoothly without letting your hips sag."],
    "One-Arm Dumbbell Row":["Support one hand on a stable bench and keep your back comfortably neutral.","Pull the dumbbell toward your hip with your elbow close to your side.","Lower slowly without twisting your torso."],
    "Dumbbell Shoulder Press":["Sit or stand with a stable trunk and dumbbells near shoulder height.","Press upward in a comfortable path without arching your back.","Lower slowly to the start position."],
    "Lateral Raise":["Stand tall with light dumbbells by your sides and elbows softly bent.","Raise arms out to the sides only to a comfortable height.","Lower slowly; avoid shrugging or swinging."],
    "Face Pull":["Set a cable or band around upper-chest height and hold it securely.","Pull toward your face with elbows comfortably out and shoulder blades moving naturally.","Return slowly; keep your neck relaxed."],
    "Pull-Up":["Use a secure bar and a grip your coach has shown you; use an assisted version if needed.","Pull smoothly until your chin approaches bar height without kicking.","Lower with control and avoid dropping suddenly."],
    "Triceps Pushdown":["Stand close to the cable with elbows near your sides.","Straighten your elbows smoothly without moving your upper arms much.","Return slowly; avoid leaning your body weight onto the handle."],
    "Overhead Triceps Extension":["Use a light, manageable weight and a stable stance or seated position.","Bend your elbows to lower the weight behind your head within a comfortable range.","Straighten your elbows smoothly without flaring or forcing them."],
    "Incline Dumbbell Press":["Set the bench at a modest incline and keep feet supported.","Lower dumbbells toward the upper chest with controlled wrists and elbows.","Press smoothly upward without bouncing."],

    "Barbell Bench Press":["Lie securely on the bench with your feet supported and eyes under the bar; use a spotter or safety catches as instructed by your coach.","Grip the bar evenly, lower it under control toward the middle of your chest while keeping wrists stacked over elbows.","Press smoothly upward without bouncing or forcing your shoulders; finish with control and follow your coach's spotting instructions."],
    "Plank":["Place your forearms or hands on a stable surface with elbows under shoulders; use knees down for an easier version.","Gently brace your middle and keep your head, trunk and hips aligned while breathing normally.","Hold only while you can maintain a steady position, then lower with control; stop if your back or shoulders become uncomfortable."],
    "Hanging Knee Raise":["Use a secure bar and a grip your coach has shown you; begin from a stable, comfortable hang with shoulders controlled.","Bend your knees and raise them smoothly without swinging or forcing extra height.","Lower slowly until you return to a steady hang; use an easier supported variation if grip or shoulder position is uncomfortable."],
    "Cable Fly":["Set handles around chest height and stand in a stable position.","Bring hands toward each other in a gentle arc with elbows softly bent.","Return slowly; use a comfortable range and light resistance."]
  };
  const safe=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const originalExerciseInfo=exerciseInfo;
  exerciseInfo=function(exid){
    const ex=db.exercises.find(e=>e.id===exid);if(!ex)return;
    const steps=guides[ex.name]||[ "Set up securely and use the equipment as your coach demonstrated.","Move slowly through a comfortable range without forcing the movement.","Return to the start under control and keep breathing steadily." ];
    const diagram='<div class="guide-flow">'+steps.map((step,i)=>'<div class="guide-step"><span>0'+(i+1)+'</span><p>'+safe(step)+'</p></div>').join('<div class="guide-arrow" aria-hidden="true">↓</div>')+'</div>';
    const content='<div class="eyebrow">'+safe(ex.muscle.toUpperCase())+' · EXERCISE GUIDE</div><h2>'+safe(ex.name)+'</h2><p class="muted">Equipment: '+safe(ex.equipment)+'</p><div class="guide-panel"><div class="section-heading"><h2>Movement guide</h2><span>3 SIMPLE STEPS</span></div>'+diagram+'</div><div class="guide-panel"><b class="guide-heading">TECHNIQUE CHECK</b><ul><li>Use a comfortable range and controlled movement.</li><li>Keep breathing; do not hold your breath.</li><li>Stop if you feel pain or become dizzy, and ask your coach to check your technique.</li></ul></div><div class="guide-panel"><b class="guide-heading">COACH NOTE</b><p class="muted">'+safe(ex.instructions||"Follow the technique your coach has demonstrated.")+'</p></div><button class="primary full" id="guidePrimary">'+(db.active?"BACK TO WORKOUT":"ADD TO QUICK SESSION")+'</button><button class="secondary full" id="guideClose">CLOSE</button>';
    modal(content);
    $("#guidePrimary").onclick=()=>{
      if(db.active){closeModal();openSession();return;}
      if(!db.active)db.active={id:id(),name:"Quick workout",started:Date.now(),exercises:[]};
      db.active.exercises.push({exerciseId:ex.id,sets:[{weight:"",reps:"",done:false,type:"Working"}]});
      persistActive();closeModal();openSession();
    };
    $("#guideClose").onclick=closeModal;
  };
  const previousModal=renderSessionModal;
  renderSessionModal=function(...args){
    previousModal(...args);
    const wrap=$("#activeExercises");if(!wrap||!db.active)return;
    [...wrap.querySelectorAll(".panel")].forEach((card,i)=>{
      const item=db.active.exercises[i];if(!item)return;
      const btn=document.createElement("button");btn.className="mini-btn guide-session-btn";btn.textContent="HOW TO DO IT";btn.onclick=()=>exerciseInfo(item.exerciseId);
      const heading=card.querySelector(".section-heading");if(heading)heading.appendChild(btn);
    });
  };
  render();
})();
