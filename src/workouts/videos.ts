// فيديوهات أداء التمارين — مقاطع يوتيوب مقصوصة على أداء التمرين فقط (بلا مقدمة أو كلام)،
// ونفس الشخص قد ما أمكن: الأساسي عارض مكتبة Renaissance Periodization القصيرة (47 تمرينًا)،
// ثم Scott Herman (20)، ثم بدائل متخصصة (41) حيث غاب المتغير الصحيح عندهما.
// القص بتضمين youtube-nocookie بمعاملات start/end وكتم الصوت؛ لا وسائط منسوخة في المستودع،
// والتشغيل يحتاج إنترنت وقت المشاهدة. حُددت الثواني بفحص المدة والإطارات/الفصول/الترجمة في 2027-01-02،
// وتُحقّق أن كل مقطع قابل للتضمين (oEmbed). حدود القص في المقاطع الطويلة تقريبية ±1–2 ثانية.
export interface ExerciseVideoClip {
  videoId: string
  start: number // ثانية بداية الأداء
  end: number // ثانية نهاية الأداء
}

export const EXERCISE_VIDEOS: Record<string, ExerciseVideoClip> = {
  bb_bench: { videoId: 'gMgvBspQ9lk', start: 0, end: 13 }, // [RP] Medium Grip Bench Press
  db_bench: { videoId: 'YQ2s_Y7g5Qk', start: 0, end: 10 }, // [RP] Flat Dumbbell Bench Press
  incline_db_press: { videoId: '5CECBjd7HLQ', start: 0, end: 12 }, // [RP] Incline Dumbbell Press
  pushup: { videoId: 'mm6_WcoCVTA', start: 0, end: 10 }, // [RP] Pushup
  machine_chest_press: { videoId: 'NwzUje3z0qY', start: 0, end: 11 }, // [RP] Machine Chest Press
  cable_fly: { videoId: '4mfLHnFL0Uw', start: 0, end: 11 }, // [RP] Cable Flye
  db_fly: { videoId: 'JFm8KbhjibM', start: 0, end: 17 }, // [RP] Flat Dumbbell Flye
  pushup_plus: { videoId: 'RFbjeyq_ZPc', start: 2, end: 14 }, // [E3 Rehab Exercise Library] Push Up Plus
  serratus_punch: { videoId: 'a78ql3Lylzk', start: 0, end: 11 }, // [The Setup - Golf Performance by Tiffany] Cable Serratus Punch
  scap_pushup: { videoId: 'rVPxe6K_8Ww', start: 1, end: 18 }, // [The Active Life] Scap Pushups
  forearm_wall_slide: { videoId: 'WIdjSjzNS2A', start: 23, end: 31 }, // [The Active Life] Serratus Wall Slides
  band_serratus_punch: { videoId: 'NkTWEsXgDlY', start: 10, end: 24 }, // [The Active Life] Standing Serratus Punches with Band
  lat_pulldown: { videoId: 'EUIri47Epcg', start: 0, end: 14 }, // [RP] Normal Grip Pulldown
  pullup: { videoId: 'iWpoegdfgtc', start: 0, end: 10 }, // [RP] Normal Grip Pullup
  bb_row: { videoId: '6FZHJGzMFEc', start: 0, end: 15 }, // [RP] Barbell Bent Over Row
  db_row: { videoId: 'DMo3HJoawrU', start: 0, end: 13 }, // [RP] Single Arm Supported Dumbbell Row
  seated_cable_row: { videoId: 'UCXxvVItLoM', start: 0, end: 17 }, // [RP] Seated Cable Row
  band_row: { videoId: 'UNIio_9Xf_Y', start: 0, end: 10 }, // [E3 Rehab Exercise Library] Standing Banded Row
  band_pulldown: { videoId: 'MDAk3N1wEfI', start: 0, end: 9 }, // [OPEX Fitness] Banded Lat Pulldown - OPEX Exercise Library
  inverted_row: { videoId: 'KOaCM1HMwU0', start: 0, end: 13 }, // [RP] Inverted Row
  back_extension: { videoId: '5_ejbGfdAQE', start: 0, end: 12 }, // [RP] 45 Degree Back Raise
  db_shrug: { videoId: '_t3lrPI6Ns4', start: 0, end: 10 }, // [RP] Dumbbell Shrug
  bb_shrug: { videoId: 'M_MjF5Nm_h4', start: 0, end: 11 }, // [RP] Barbell Shrug
  cable_shrug: { videoId: 'YykmcX2b-LY', start: 0, end: 8 }, // [RP] Cable Shrug
  incline_db_shrug: { videoId: '35wAsOWCyVM', start: 0, end: 8 }, // [FITASTIC] Incline Dumbbell Shrug
  prone_y_raise: { videoId: 'MDoscBljij4', start: 15, end: 32 }, // [CMP Gyms] How To Perform Prone Y Raises
  farmers_carry: { videoId: 'Tgi5SNDbBZQ', start: 86, end: 109 }, // [Scott] How To: Farmers Walk
  superman: { videoId: 'W8vlZfmxOpM', start: 0, end: 4 }, // [OPEX Fitness] Superman Hold - OPEX Exercise Library
  bird_dog: { videoId: 'FWjz8ozyVq8', start: 0, end: 17 }, // [OPEX Fitness] 2 Point Bird Dog
  good_morning: { videoId: 'dEJ0FTm-CEk', start: 0, end: 15 }, // [RP] High Bar Good Morning
  db_ohp: { videoId: 'HzIiNhHhhtA', start: 0, end: 13 }, // [RP] Seated Dumbbell Shoulder Press
  bb_ohp: { videoId: 'G2qpTG1Eh40', start: 0, end: 11 }, // [RP] Standing Barbell Shoulder Press
  machine_shoulder_press: { videoId: 'WvLMauqrnK8', start: 0, end: 13 }, // [RP] Machine Shoulder Press
  pike_pushup: { videoId: 'xX9bSZyy3IA', start: 0, end: 12 }, // [FitnessFAQs Daniel] Your Shoulders Need Pike Push-Ups
  lateral_raise: { videoId: 'OuG1smZTsQQ', start: 0, end: 11 }, // [RP] Lateral Raise
  cable_lateral_raise: { videoId: 'lq7eLC30b9w', start: 0, end: 10 }, // [RP] Leaning Cable Lateral Raise
  band_lateral_raise: { videoId: 'ggiz80ZzNr0', start: 1, end: 16 }, // [CMP Gyms] Band Lateral Raises
  face_pull: { videoId: '-MODnZdnmAQ', start: 0, end: 11 }, // [RP] Cable Rope Facepull
  reverse_fly: { videoId: '34gVHrkaiz0', start: 0, end: 11 }, // [RP] Bent Lateral Raise
  band_pull_apart: { videoId: 'pASXdGKh-nc', start: 0, end: 9 }, // [OPEX Fitness] Band Pull Apart - Opex Exercise Library
  reverse_pec_deck: { videoId: '5YK4bgzXDp0', start: 0, end: 13 }, // [RP] Machine Reverse Flye
  cable_rear_fly: { videoId: 'qz1OLup4W_M', start: 0, end: 11 }, // [RP] Cable Single Arm Rear Delt Raise
  prone_t_raise: { videoId: 'qZ9HUW7RZC4', start: 0, end: 9 }, // [OPEX Fitness] Prone T on Bench - Opex Exercise Library
  db_curl: { videoId: 'iixND1P2lik', start: 0, end: 14 }, // [RP] Alternating Dumbbell Curl
  bb_curl: { videoId: 'JnLFSFurrqQ', start: 0, end: 14 }, // [RP] Barbell Curl Normal Grip
  hammer_curl: { videoId: 'XOEL4MgekYE', start: 0, end: 13 }, // [RP] Hammer Curl
  cable_curl: { videoId: 'opFVuRi_3b8', start: 0, end: 14 }, // [RP] Cable EZ Bar Curl
  band_curl: { videoId: '0hZboUNuogA', start: 0, end: 11 }, // [OPEX Fitness] Banded Bicep Curl
  db_wrist_curl: { videoId: '2wPpcJBe03o', start: 0, end: 13 }, // [RP] Dumbbell Bench Wrist Curl
  reverse_wrist_curl: { videoId: 'osYPwlBiCRM', start: 0, end: 10 }, // [Ellipse Athletics] Dumbbell Reverse Wrist Curl
  dead_hang: { videoId: '0Bx_Ap7-EwU', start: 0, end: 8 }, // [OPEX Fitness] Dead Hang
  reverse_curl: { videoId: 'SQOsKWSHTMo', start: 50, end: 74 }, // [Scott] How To: Reverse Grip Straight-Bar Bicep Curl
  cable_pushdown: { videoId: '6Fzep104f0s', start: 0, end: 12 }, // [RP] Cable Triceps Pushdown
  oh_db_extension: { videoId: '-Vyt2QdsR7E', start: 76, end: 89 }, // [Scott] How To: Standing Overhead Dumbbell Tricep Extension
  skull_crusher: { videoId: 'l3rHYPtMUo8', start: 0, end: 14 }, // [RP] Barbell Skullcrusher
  bench_dip: { videoId: 'c3ZGl4pAwZ4', start: 48, end: 63 }, // [Scott] How To: Bench Dip
  diamond_pushup: { videoId: 'Lz1aFtuNvEQ', start: 0, end: 12 }, // [RP] Narrow Pushup
  band_pushdown: { videoId: 'rdEIMo7EKyA', start: 0, end: 8 }, // [OPEX Fitness] Banded Tricep Pushdown
  bb_squat: { videoId: 'i7J5h7BJ07g', start: 0, end: 10 }, // [RP] High Bar Squat
  goblet_squat: { videoId: 'MeIiIdhvXT4', start: 62, end: 80 }, // [Scott] How To: Goblet Squat
  bw_squat: { videoId: 'jQr-Zo4m0os', start: 40, end: 52 }, // [Scott] How To: Air Squat
  leg_press: { videoId: 'yZmx_Ac3880', start: 0, end: 11 }, // [RP] Leg Press
  rdl: { videoId: 'CN_7cz3P-1U', start: 0, end: 15 }, // [RP] Stiff Legged Deadlift
  db_rdl: { videoId: 'FQKfr1YDhEk', start: 62, end: 90 }, // [Scott] How To: Dumbbell Romanian Deadlift
  hip_thrust: { videoId: 'EF7jXP17DPE', start: 0, end: 11 }, // [RP] Barbell Hip Thrust
  glute_bridge: { videoId: '8bbE64NuDTU', start: 104, end: 129 }, // [Scott] How To: Glute Bridge
  split_squat: { videoId: 'jNihW0WDIL4', start: 0, end: 9 }, // [RP] Split Squat
  db_lunge: { videoId: 'eFWCn5iEbTU', start: 0, end: 10 }, // [RP] Dumbbell Walking Lunge
  leg_curl: { videoId: 'n5WDXD_mpVY', start: 0, end: 13 }, // [RP] Lying Leg Curl
  leg_extension: { videoId: 'm0FOpMEgero', start: 0, end: 11 }, // [RP] Leg Extension
  calf_raise: { videoId: '3UWi44yN-wM', start: 30, end: 45 }, // [Scott] How To: Standing Barbell Calf Raise
  cable_hip_adduction: { videoId: '5Mkus4JdXDE', start: 41, end: 60 }, // [Scott] How To: Hip Adduction (LF Cable)
  copenhagen_plank: { videoId: 'aDsaGBnvDQo', start: 0, end: 11 }, // [E3 Rehab] Copenhagen Plank
  single_leg_calf_raise: { videoId: 'ORT4oJ_R8Qs', start: 26, end: 34 }, // [Scott] How To: Single-Leg Calf Raise
  db_calf_raise: { videoId: 'ADIDoYt_ko4', start: 0, end: 13 }, // [OPEX Fitness] Dumbbell Standing Calf Raise
  bb_calf_raise: { videoId: '3UWi44yN-wM', start: 38, end: 55 }, // [Scott] How To: Standing Barbell Calf Raise
  seated_calf_raise: { videoId: '3ZRe_QpvRPg', start: 0, end: 15 }, // [PureGym] How To Do A Seated Calf Raise
  leg_press_calf: { videoId: 'KxEYX_cuesM', start: 0, end: 13 }, // [RP] Leg Press Calves
  machine_hip_adduction: { videoId: 'GmRSV_n2E_0', start: 102, end: 116 }, // [Scott] How To: Hip Adduction (Cybex)
  side_lying_adduction: { videoId: 'IRTOxKB6h2s', start: 0, end: 11 }, // [E3 Rehab] Copenhagen Adductor Exercise: Level 1 - Side Lying Leg Raise (FIFA 11+
  band_hip_adduction: { videoId: 'hG-d8uSJme4', start: 0, end: 17 }, // [E3 Rehab] Resisted Hip Adduction
  cossack_squat: { videoId: 'tpczTeSkHz0', start: 37, end: 46 }, // [FitnessFAQs Daniel] How to Cossack Squat Mobility Exercise: Tutorial & Progressions
  plank: { videoId: 'pSHjTRCQxIw', start: 39, end: 53 }, // [Scott] How To: Plank
  side_plank: { videoId: 'Oe9Tp9SvTCE', start: 0, end: 18 }, // [PureGym] How To Do A Side Plank
  russian_twist: { videoId: '99T1EfpMwPA', start: 0, end: 20 }, // [PureGym] How To Do A Russian Twist
  cable_woodchopper: { videoId: 'pAplQXk3dkU', start: 83, end: 98 }, // [Scott] How To: Oblique Twist "Wood Chopper" (LF CAble)
  pallof_press: { videoId: 'HXrLaqNIkTs', start: 0, end: 11 }, // [PureGym] How To Do A Pallof Press
  dead_bug: { videoId: 'BZYaCzbP09M', start: 0, end: 19 }, // [E3 Rehab] Dead Bug
  crunch: { videoId: 'NGRKFMKhF8s', start: 53, end: 68 }, // [Scott] How To: Floor Crunch
  hanging_knee_raise: { videoId: 'RD_A-Z15ER4', start: 0, end: 9 }, // [RP] Hanging Knee Raise
  cable_crunch: { videoId: '6GMKPQVERzw', start: 0, end: 10 }, // [RP] Rope Crunch
  bicycle_crunch: { videoId: 'wnuLak2onoA', start: 0, end: 19 }, // [PureGym] AB EXERCISE - How to do a bicycle crunch
  heel_touches: { videoId: '9bR-elyolBQ', start: 19, end: 34 }, // [Leap Fitness] How to Do: HEEL TOUCH
  deadlift: { videoId: 'AweC3UaM14o', start: 0, end: 11 }, // [RP] Deadlift
  kb_swing: { videoId: '1FjAoO5McVI', start: 0, end: 19 }, // [PureGym] How To Do A Kettlebell Swing (Two Handed)
  db_thruster: { videoId: 'sLIswEpOHng', start: 0, end: 7 }, // [OPEX Fitness] Dumbbell Thruster
  burpee: { videoId: 'hX9z7uUBJOY', start: 67, end: 85 }, // [Scott] How To: Burpee
  treadmill_walk: { videoId: 'Zr6HSJDyxMs', start: 71, end: 93 }, // [Scott] Treadmill Cardio-Agility Routine!
  bike: { videoId: 'NwwDBARCGgo', start: 22, end: 29 }, // [PureGym] How To Use The Stationary Bike
  brisk_walk: { videoId: 'q3JYT_jKs7Y', start: 59, end: 69 }, // [SIKANA English] How to Walk Faster | Power Walking
  jumping_jacks: { videoId: 'ttVmvj88Zwc', start: 0, end: 11 }, // [PureGym] How To Do Jumping Jacks
  arm_circles: { videoId: 'bP52FXTlzjA', start: 58, end: 71 }, // [Scott] How To: Arm Circles
  hip_hinge_drill: { videoId: 'Gs6--_Mk3WE', start: 5, end: 23 }, // [Medbridge] How to Do a Standing Hip Hinge | Medbridge
  bw_squat_warmup: { videoId: 'jQr-Zo4m0os', start: 38, end: 54 }, // [Scott] How To: Air Squat
  hamstring_stretch: { videoId: 'CkFEKzlu6w8', start: 6, end: 20 }, // [FitnessFAQs] Hamstring Stretches
  hip_flexor_stretch: { videoId: 'TNs9KLKxVz4', start: 14, end: 22 }, // [FitnessFAQs] Hip Flexor Stretches: Stretching in 60 Seconds
  chest_doorway_stretch: { videoId: 'B9uY01NoqBg', start: 18, end: 36 }, // [Baptist Health] Doorway Stretch
  child_pose: { videoId: 'DMwRPGMPB10', start: 8, end: 22 }, // [Leap Fitness] How to Do: CHILD POSE
}

export const videoFor = (exerciseId: string): ExerciseVideoClip | undefined => EXERCISE_VIDEOS[exerciseId]
