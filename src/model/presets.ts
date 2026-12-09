import {
  CompetencyDef,
  EmployeeProfile,
  ModelParameters,
  ScenarioPreset,
} from './types';

export const COMPETENCIES: CompetencyDef[] = [
  {
    id: 'EM-1',
    nameRu: 'Диагностика оборудования',
    nameEn: 'Equipment diagnostics',
    indicatorsRu: 'Оценка состояния по датчикам и планирование ТО',
    indicatorsEn: 'Sensor diagnostics and condition-based maintenance',
    requiredLevel: 2 / 3,
    defaultHalfLifeYears: 3,
    defaultRequiredFte: 1.5,
  },
  {
    id: 'QP-1',
    nameRu: 'Контроль качества (SPC)',
    nameEn: 'Quality control (SPC)',
    indicatorsRu: 'Контрольные карты и оценка воспроизводимости процесса',
    indicatorsEn: 'Control charts and process capability assessment',
    requiredLevel: 1,
    defaultHalfLifeYears: 3,
    defaultRequiredFte: 1.0,
  },
  {
    id: 'SO-1',
    nameRu: 'Безопасная эксплуатация',
    nameEn: 'Safe operation',
    indicatorsRu: 'Выявление опасностей и меры снижения рисков',
    indicatorsEn: 'Hazard identification and risk mitigation',
    requiredLevel: 2 / 3,
    defaultHalfLifeYears: 8,
    defaultRequiredFte: 1.0,
  },
];

export const DEFAULT_TEAM: EmployeeProfile[] = [
  {
    id: 'emp-a',
    nameRu: 'Сотрудник A',
    nameEn: 'Employee A',
    roleRu: 'Старший специалист',
    roleEn: 'Senior specialist',
    levels: {
      'EM-1': 2 / 3,
      'QP-1': 1 / 3,
      'SO-1': 1 / 3,
    },
    availability: {
      'EM-1': 1.0,
      'QP-1': 0.5,
      'SO-1': 0.5,
    },
  },
  {
    id: 'emp-b',
    nameRu: 'Сотрудник B',
    nameEn: 'Employee B',
    roleRu: 'Младший специалист',
    roleEn: 'Junior specialist',
    levels: {
      'EM-1': 1 / 3,
      'QP-1': 1 / 3,
      'SO-1': 1 / 3,
    },
    availability: {
      'EM-1': 0.5,
      'QP-1': 0.5,
      'SO-1': 0.5,
    },
  },
];

export const DEFAULT_PARAMETERS: ModelParameters = {
  aggregationRule: 'max',
  lqOrder: 2,
  tierWeights: {
    T0: 0.0,
    T1: 0.5,
    T2: 0.75,
    T3: 1.0,
  },
  useRecency: false,
  halfLives: {
    'EM-1': 3,
    'QP-1': 3,
    'SO-1': 8,
  },
  useCorroboration: false,
  useAttestedLevel: true,
  useNormalizedPriority: true,
  useFteExtension: false,
  requiredFte: {
    'EM-1': 1.5,
    'QP-1': 1.0,
    'SO-1': 1.0,
  },
};

export const SCENARIO_PRESETS: ScenarioPreset[] = [
  {
    id: 'scenario-1',
    category: 'article',
    titleRu: 'Сценарий 1 · Резюме vs факты',
    titleEn: 'Scenario 1 · Keywords vs evidence',
    badgeRu: 'Базовый кейс',
    badgeEn: 'Core case',
    summaryRu:
      'Идеальное по ключевым словам резюме A без фактов проигрывает узкому специалисту B с тестом и сертификатом, который закрывает 50% дефицита.',
    summaryEn:
      'Keyword-rich resume A without proof loses to focused candidate B (test + certificate), who closes 50% of the team gap.',
    reviewerRefRu: '',
    reviewerRefEn: '',
    paramOverrides: {
      aggregationRule: 'max',
      useRecency: false,
      useCorroboration: false,
      useAttestedLevel: true,
      useNormalizedPriority: true,
      useFteExtension: false,
    },
    candidates: [
      {
        id: 'A',
        labelRu: 'Кандидат A',
        labelEn: 'Candidate A',
        subtitleRu: '100% ключевых слов, нет фактов в дефицитах',
        subtitleEn: '100% keywords, unproven in deficit skills',
        claims: {
          'EM-1': { claimedLevel: 1, attestedLevel: 1, tier: 'T1', ageYears: 0, independentSources: 1 },
          'QP-1': { claimedLevel: 1, attestedLevel: 1, tier: 'T0', ageYears: 0, independentSources: 1 },
          'SO-1': { claimedLevel: 1, attestedLevel: 1, tier: 'T0', ageYears: 0, independentSources: 1 },
        },
      },
      {
        id: 'B',
        labelRu: 'Кандидат B',
        labelEn: 'Candidate B',
        subtitleRu: 'Узкий профиль, подтверждён тестом и сертификатом',
        subtitleEn: 'Focused profile, verified by test & credential',
        claims: {
          'EM-1': { claimedLevel: 0, attestedLevel: 0, tier: 'T0', ageYears: 0, independentSources: 1 },
          'QP-1': { claimedLevel: 2 / 3, attestedLevel: 2 / 3, tier: 'T3', ageYears: 0, independentSources: 1 },
          'SO-1': { claimedLevel: 2 / 3, attestedLevel: 2 / 3, tier: 'T2', ageYears: 0, independentSources: 1 },
        },
      },
      {
        id: 'C',
        labelRu: 'Кандидат C',
        labelEn: 'Candidate C',
        subtitleRu: 'Силён только в уже закрытом навыке',
        subtitleEn: 'Strong only where team is already covered',
        claims: {
          'EM-1': { claimedLevel: 1, attestedLevel: 1, tier: 'T2', ageYears: 0, independentSources: 1 },
          'QP-1': { claimedLevel: 0, attestedLevel: 0, tier: 'T0', ageYears: 0, independentSources: 1 },
          'SO-1': { claimedLevel: 0, attestedLevel: 0, tier: 'T0', ageYears: 0, independentSources: 1 },
        },
      },
    ],
  },
  {
    id: 'scenario-2',
    category: 'article',
    titleRu: 'Сценарий 2 · Честные профили',
    titleEn: 'Scenario 2 · Verified claims',
    badgeRu: 'Граничный кейс',
    badgeEn: 'Boundary case',
    summaryRu:
      'Все кандидаты подтверждают заявленный уровень. В этом случае отбор по резюме и оценка по фактам дают одинаковый рейтинг (D > E > F).',
    summaryEn:
      'All candidates substantiate what they claim. Keyword screening and evidence scoring yield the exact same ranking (D > E > F).',
    reviewerRefRu: '',
    reviewerRefEn: '',
    paramOverrides: {
      aggregationRule: 'max',
      useRecency: false,
      useCorroboration: false,
      useAttestedLevel: true,
      useNormalizedPriority: true,
      useFteExtension: false,
    },
    candidates: [
      {
        id: 'D',
        labelRu: 'Кандидат D',
        labelEn: 'Candidate D',
        subtitleRu: 'Закрывает 100% дефицита команды',
        subtitleEn: 'Closes 100% of team deficit',
        claims: {
          'EM-1': { claimedLevel: 2 / 3, attestedLevel: 2 / 3, tier: 'T2', ageYears: 0, independentSources: 1 },
          'QP-1': { claimedLevel: 1, attestedLevel: 1, tier: 'T3', ageYears: 0, independentSources: 1 },
          'SO-1': { claimedLevel: 1, attestedLevel: 1, tier: 'T3', ageYears: 0, independentSources: 1 },
        },
      },
      {
        id: 'E',
        labelRu: 'Кандидат E',
        labelEn: 'Candidate E',
        subtitleRu: 'Сертификаты T2 по обоим дефицитам',
        subtitleEn: 'T2 credentials in both gap skills',
        claims: {
          'EM-1': { claimedLevel: 0, attestedLevel: 0, tier: 'T0', ageYears: 0, independentSources: 1 },
          'QP-1': { claimedLevel: 2 / 3, attestedLevel: 2 / 3, tier: 'T2', ageYears: 0, independentSources: 1 },
          'SO-1': { claimedLevel: 2 / 3, attestedLevel: 2 / 3, tier: 'T2', ageYears: 0, independentSources: 1 },
        },
      },
      {
        id: 'F',
        labelRu: 'Кандидат F',
        labelEn: 'Candidate F',
        subtitleRu: 'Подтверждён только закрытый навык EM-1',
        subtitleEn: 'Verified only in covered EM-1',
        claims: {
          'EM-1': { claimedLevel: 2 / 3, attestedLevel: 2 / 3, tier: 'T2', ageYears: 0, independentSources: 1 },
          'QP-1': { claimedLevel: 0, attestedLevel: 0, tier: 'T0', ageYears: 0, independentSources: 1 },
          'SO-1': { claimedLevel: 0, attestedLevel: 0, tier: 'T0', ageYears: 0, independentSources: 1 },
        },
      },
    ],
  },
  {
    id: 'intermediate-mixed',
    category: 'intermediate',
    titleRu: 'Промежуточный 1 · Смешанный поток',
    titleEn: 'Intermediate 1 · Mixed pipeline',
    badgeRu: 'Переходный пул',
    badgeEn: 'Mixed pool',
    summaryRu:
      'Скромный кандидат занизил резюме при сильном тесте, второй завысил ожидания относительно факта, третий опирается только на портфолио (T1).',
    summaryEn:
      'A modest candidate understates despite a strong test, another overstates relative to test results, and a third relies on portfolio artifacts (T1).',
    reviewerRefRu: '',
    reviewerRefEn: '',
    paramOverrides: {
      aggregationRule: 'max',
      useRecency: false,
      useCorroboration: false,
      useAttestedLevel: true,
      useNormalizedPriority: true,
      useFteExtension: false,
    },
    candidates: [
      {
        id: 'M1',
        labelRu: 'Кандидат M1',
        labelEn: 'Candidate M1',
        subtitleRu: 'Портфолио T1 в QP-1, без фактов в SO-1',
        subtitleEn: 'T1 portfolio in QP-1, unverified SO-1',
        claims: {
          'EM-1': { claimedLevel: 1, attestedLevel: 1, tier: 'T2', ageYears: 0, independentSources: 1 },
          'QP-1': { claimedLevel: 1, attestedLevel: 1, tier: 'T1', ageYears: 0, independentSources: 1 },
          'SO-1': { claimedLevel: 2 / 3, attestedLevel: 2 / 3, tier: 'T0', ageYears: 0, independentSources: 1 },
        },
      },
      {
        id: 'M2',
        labelRu: 'Скромный (M2)',
        labelEn: 'Modest (M2)',
        subtitleRu: 'Заявил 1/3, но тест T3 показал 2/3',
        subtitleEn: 'Claimed 1/3, live test T3 showed 2/3',
        claims: {
          'EM-1': { claimedLevel: 0, attestedLevel: 0, tier: 'T0', ageYears: 0, independentSources: 1 },
          'QP-1': { claimedLevel: 1 / 3, attestedLevel: 2 / 3, tier: 'T3', ageYears: 0, independentSources: 1 },
          'SO-1': { claimedLevel: 1 / 3, attestedLevel: 2 / 3, tier: 'T2', ageYears: 0, independentSources: 1 },
        },
      },
      {
        id: 'M3',
        labelRu: 'Завысивший (M3)',
        labelEn: 'Overstating (M3)',
        subtitleRu: 'Заявил 1.0, но тест T3 показал 2/3',
        subtitleEn: 'Claimed 1.0, live test T3 showed 2/3',
        claims: {
          'EM-1': { claimedLevel: 2 / 3, attestedLevel: 2 / 3, tier: 'T1', ageYears: 0, independentSources: 1 },
          'QP-1': { claimedLevel: 1, attestedLevel: 2 / 3, tier: 'T3', ageYears: 0, independentSources: 1 },
          'SO-1': { claimedLevel: 1, attestedLevel: 1 / 3, tier: 'T2', ageYears: 0, independentSources: 1 },
        },
      },
    ],
  },
  {
    id: 'intermediate-dynamics',
    category: 'intermediate',
    titleRu: 'Промежуточный 2 · Стаж и триангуляция',
    titleEn: 'Intermediate 2 · Decay & triangulation',
    badgeRu: 'Динамика следов',
    badgeEn: 'Trace dynamics',
    summaryRu:
      'Учитывает давность сертификатов (снижение веса со временем) и сходимость нескольких независимых источников с защитой от накрутки.',
    summaryEn:
      'Combines certificate aging (exponential decay) with independent-source corroboration capped below live testing.',
    reviewerRefRu: '',
    reviewerRefEn: '',
    paramOverrides: {
      aggregationRule: 'max',
      useRecency: true,
      halfLives: { 'EM-1': 3, 'QP-1': 3, 'SO-1': 3 },
      useCorroboration: true,
      useAttestedLevel: true,
      useNormalizedPriority: true,
      useFteExtension: false,
    },
    candidates: [
      {
        id: 'A+',
        labelRu: 'Кандидат A+ (2 ист. T1)',
        labelEn: 'Candidate A+ (2 T1 sources)',
        subtitleRu: '2 независимых артефакта T1 по QP-1',
        subtitleEn: '2 independent T1 sources in QP-1',
        claims: {
          'EM-1': { claimedLevel: 1, attestedLevel: 1, tier: 'T1', ageYears: 0, independentSources: 1 },
          'QP-1': { claimedLevel: 1, attestedLevel: 1, tier: 'T1', ageYears: 0, independentSources: 2 },
          'SO-1': { claimedLevel: 1, attestedLevel: 1, tier: 'T0', ageYears: 0, independentSources: 1 },
        },
      },
      {
        id: 'B*',
        labelRu: 'Кандидат B* (устар. T2)',
        labelEn: 'Candidate B* (aged T2)',
        subtitleRu: 'Свежий тест T3 по QP-1, старый T2 (1.8 г.)',
        subtitleEn: 'Fresh T3 in QP-1, aged T2 (1.8y) in SO-1',
        claims: {
          'EM-1': { claimedLevel: 0, attestedLevel: 0, tier: 'T0', ageYears: 0, independentSources: 1 },
          'QP-1': { claimedLevel: 2 / 3, attestedLevel: 2 / 3, tier: 'T3', ageYears: 0, independentSources: 1 },
          'SO-1': { claimedLevel: 2 / 3, attestedLevel: 2 / 3, tier: 'T2', ageYears: 1.8, independentSources: 1 },
        },
      },
      {
        id: 'E*',
        labelRu: 'Кандидат E* (устар. T2/T2)',
        labelEn: 'Candidate E* (aged T2/T2)',
        subtitleRu: 'Оба сертификата T2 старше 2 лет',
        subtitleEn: 'Both T2 credentials over 2 years old',
        claims: {
          'EM-1': { claimedLevel: 0, attestedLevel: 0, tier: 'T0', ageYears: 0, independentSources: 1 },
          'QP-1': { claimedLevel: 2 / 3, attestedLevel: 2 / 3, tier: 'T2', ageYears: 2.0, independentSources: 1 },
          'SO-1': { claimedLevel: 2 / 3, attestedLevel: 2 / 3, tier: 'T2', ageYears: 2.0, independentSources: 1 },
        },
      },
    ],
  },
];
