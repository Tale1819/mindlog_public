
export const symptomCategories = [
    { id: 'mood', name: '기분·감정' },
    { id: 'anxiety', name: '불안·공황' },
    { id: 'safety', name: '충동·안전' },
    { id: 'cognition', name: '인지·집중' },
    { id: 'sleep', name: '수면·에너지' },
    { id: 'daily', name: '행동·신체' },
  ] as const
  
  export type SymptomCategory =
    (typeof symptomCategories)[number]['id']
  
  export interface Symptom {
    id: string
    name: string
    category: SymptomCategory
  }
  
  export const symptoms: Symptom[] = [
    // 기분·감정
    { id: 'depressed', name: '우울', category: 'mood' },
    { id: 'low_motivation', name: '무기력', category: 'mood' },
    { id: 'emptiness', name: '공허함', category: 'mood' },
    { id: 'crying', name: '눈물', category: 'mood' },
    { id: 'irritability', name: '예민함', category: 'mood' },
    { id: 'anger', name: '짜증', category: 'mood' },
    { id: 'self_blame', name: '자책', category: 'mood' },
    { id: 'guilt', name: '죄책감', category: 'mood' },
    { id: 'mood_swings', name: '감정 기복', category: 'mood' },
    { id: 'anhedonia', name: '즐거움 감소', category: 'mood' },
    { id: 'numbness', name: '감정이 무뎌짐', category: 'mood' },
    { id: 'elevated_mood', name: '기분이 과하게 들뜸', category: 'mood' },
    { id: 'hopelessness', name: '절망감', category: 'mood' },
  
    // 불안·공황
    { id: 'anxiety', name: '불안', category: 'anxiety' },
    { id: 'panic', name: '공황 발작', category: 'anxiety' },
    { id: 'restlessness', name: '초조함', category: 'anxiety' },
    { id: 'worry', name: '과도한 걱정', category: 'anxiety' },
    { id: 'tension', name: '긴장', category: 'anxiety' },
    { id: 'palpitations', name: '두근거림', category: 'anxiety' },
    { id: 'chest_tightness', name: '가슴 답답함', category: 'anxiety' },
    { id: 'short_breath', name: '숨 가쁨', category: 'anxiety' },
    { id: 'trembling', name: '손 떨림', category: 'anxiety' },
    { id: 'cold_sweat', name: '식은땀', category: 'anxiety' },
    { id: 'dizziness', name: '어지러움', category: 'anxiety' },
  
    // 충동·안전
    { id: 'self_harm_urge', name: '자해 충동', category: 'safety' },
    { id: 'self_harm_action', name: '실제 자해 행동', category: 'safety' },
    { id: 'suicidal_thoughts', name: '죽고 싶은 생각', category: 'safety' },
    { id: 'disappear', name: '사라지고 싶은 마음', category: 'safety' },
    { id: 'impulsivity', name: '충동 조절 어려움', category: 'safety' },
    { id: 'anger_outburst', name: '분노 폭발', category: 'safety' },
    { id: 'risky_urge', name: '위험한 행동 충동', category: 'safety' },
  
    // 인지·집중
    { id: 'poor_focus', name: '집중력 저하', category: 'cognition' },
    { id: 'forgetfulness', name: '깜빡함', category: 'cognition' },
    { id: 'brain_fog', name: '멍함', category: 'cognition' },
    { id: 'overthinking', name: '생각이 너무 많음', category: 'cognition' },
    { id: 'racing_thoughts', name: '생각이 빠르게 이어짐', category: 'cognition' },
    { id: 'indecision', name: '결정하기 어려움', category: 'cognition' },
    { id: 'derealization', name: '현실감이 떨어짐', category: 'cognition' },
    { id: 'depersonalization', name: '내가 낯설게 느껴짐', category: 'cognition' },
    { id: 'task_start', name: '할 일 시작하기 어려움', category: 'cognition' },
    { id: 'task_finish', name: '일 마무리 어려움', category: 'cognition' },
  
    // 수면·에너지
    { id: 'insomnia', name: '잠들기 어려움', category: 'sleep' },
    { id: 'night_waking', name: '자주 깸', category: 'sleep' },
    { id: 'early_waking', name: '너무 일찍 깸', category: 'sleep' },
    { id: 'oversleeping', name: '과도한 수면', category: 'sleep' },
    { id: 'nightmares', name: '악몽', category: 'sleep' },
    { id: 'daytime_sleepiness', name: '낮에 졸림', category: 'sleep' },
    { id: 'fatigue', name: '피로감', category: 'sleep' },
    { id: 'high_energy', name: '에너지 과다', category: 'sleep' },
    { id: 'reduced_sleep_need', name: '잠이 적어도 피곤하지 않음', category: 'sleep' },
  
    // 행동·신체
    { id: 'social_avoidance', name: '사람 피하기', category: 'daily' },
    { id: 'contact_difficulty', name: '연락하기 어려움', category: 'daily' },
    { id: 'going_out_difficulty', name: '외출하기 어려움', category: 'daily' },
    { id: 'daily_function', name: '일상생활 유지 어려움', category: 'daily' },
    { id: 'agitation', name: '안절부절못함', category: 'daily' },
    { id: 'overspending_urge', name: '과소비 충동', category: 'daily' },
    { id: 'increased_appetite', name: '식욕 증가', category: 'daily' },
    { id: 'decreased_appetite', name: '식욕 감소', category: 'daily' },
    { id: 'binge_eating', name: '폭식', category: 'daily' },
    { id: 'nausea', name: '메스꺼움', category: 'daily' },
    { id: 'headache', name: '두통', category: 'daily' },
  ]
  
  export const defaultFavoriteIds = [
    'depressed',
    'anxiety',
    'low_motivation',
    'panic',
    'brain_fog',
    'irritability',
    'crying',
    'poor_focus',
    'fatigue',
    'self_harm_urge',
    'suicidal_thoughts',
    'emptiness',
  ]
  