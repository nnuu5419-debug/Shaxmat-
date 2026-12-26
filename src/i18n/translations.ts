import {
  DifficultyLevel,
  EcoFamily,
  Language,
  Opening,
  OpeningCategory,
  OpeningSide,
  OpeningVariation,
} from '@/src/types/chess';

export interface TranslationDict {
  brand: string;
  nav: {
    explorer: string;
    trainer: string;
    endgames: string;
    admin: string;
    startTraining: string;
    manageContent: string;
    repertoire: string;
  };
  hero: {
    eyebrow: string;
    headline: string;
    subtext: string;
    explorePrefix: string;
    filterPrompt: string;
    pause: string;
    play: string;
    openLine: string;
    start: string;
    startingPosition: string;
    stats: {
      openings: string;
      variations: string;
      readyReview: string;
      accuracy: string;
      mastered: string;
      bestStreak: string;
    };
  };
  filters: {
    allLines: string;
    allRepertoire: string;
    white: string;
    whiteRepertoire: string;
    black: string;
    blackDefenses: string;
    traps: string;
    endgames: string;
    beginner: string;
    allLevels: string;
    allEco: string;
  };
  ecoVolumes: Record<EcoFamily, string>;
  sides: Record<OpeningSide, string>;
  difficulties: Record<DifficultyLevel, string>;
  categories: Record<OpeningCategory, string>;
  explorer: {
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    emptyTitle: string;
    emptyDesc: string;
    resetFilters: string;
    featured: string;
    lines: string;
    plies: string;
    newLabel: string;
    bestLabel: string;
    dueLabel: string;
    study: string;
    train: string;
    showingCount: string;
  };
  workspace: {
    backToExplorer: string;
    studyMode: string;
    trainerMode: string;
    walnut: string;
    marble: string;
    obsidian: string;
    arrows: string;
    flip: string;
    legendMain: string;
    legendAlt: string;
    legendTrap: string;
    rightDragHint: string;
    auto: string;
    pause: string;
    variationsTitle: string;
    openingOverview: string;
    whyMove: string;
    alternativeLabel: string;
    returnMainLine: string;
    trapWarning: string;
    exploreAlternative: string;
    moveTree: string;
    plansStructure: string;
    keyPlans: string;
    pawnStructure: string;
    practiceInTrainer: string;
    streak: string;
    accuracy: string;
    progress: string;
    lineCompleted: string;
    completedSummary: string;
    nextReviewToday: string;
    nextReviewDays: string;
    practiceAgain: string;
    nextOpening: string;
    playingAs: string;
    opponentMoving: string;
    retryMove: string;
    yourTurn: string;
    best: string;
    hintLabel: string;
    showHint: string;
    restart: string;
    movesPlayed: string;
    firstMovePrompt: string;
    playWhiteStart: string;
    waitBlackStart: string;
    opponentPlayed: string;
    findContinuation: string;
    correctMove: string;
    wrongMove: string;
    tryAgainHint: string;
    board3dHint: string;
    hideCamera: string;
    camera: string;
    camTop: string;
    camBroadcast: string;
    camDramatic: string;
    orbit: string;
    webglUnavailable: string;
    switchTo2d: string;
  };
  admin: {
    backToAcademy: string;
    unlockTitle: string;
    unlockDesc: string;
    pinLabel: string;
    demoDefault: string;
    pinPlaceholder: string;
    pinError: string;
    unlockBtn: string;
    quickDemo: string;
    title: string;
    subtitle: string;
    lock: string;
    tabOpenings: string;
    tabBanner: string;
    tabBackup: string;
    storedCount: string;
    newOpening: string;
    colOpening: string;
    colEco: string;
    colSide: string;
    colLevel: string;
    colMoves: string;
    colActions: string;
    confirm: string;
    cancel: string;
    saveOpening: string;
    saveBanner: string;
    visible: string;
    exportTitle: string;
    exportDesc: string;
    downloadJson: string;
    importTitle: string;
    importDesc: string;
    chooseFile: string;
    validateImport: string;
    restoreTitle: string;
    restoreDesc: string;
    resetDefaults: string;
  };
  bannerFallback: {
    label: string;
    headline: string;
    subtext: string;
    ctaText: string;
  };
}

export const TRANSLATIONS: Record<Language, TranslationDict> = {
  en: {
    brand: 'Chess Openings Academy',
    nav: {
      explorer: 'Explorer',
      trainer: 'Trainer',
      endgames: 'Endgames',
      admin: 'Admin',
      startTraining: 'Start Training',
      manageContent: 'Manage Content',
      repertoire: 'Repertoire',
    },
    hero: {
      eyebrow: 'Complete ECO Opening Encyclopedia',
      headline: 'Play every opening with quiet conviction.',
      subtext:
        'Explore every major chess opening family from A00 to E99 with all starting variations, strategic plans, and spaced repetition drills on fluid 2D and sculpted 3D boards.',
      explorePrefix: 'Explore',
      filterPrompt: 'Jump directly to a repertoire focus',
      pause: 'Pause',
      play: 'Play',
      openLine: 'Open Line',
      start: 'Start',
      startingPosition: 'Starting position',
      stats: {
        openings: 'Opening families',
        variations: 'Starting variations',
        readyReview: 'Ready for review',
        accuracy: 'Drill accuracy',
        mastered: 'Lines mastered',
        bestStreak: 'best streak',
      },
    },
    filters: {
      allLines: 'All Lines',
      allRepertoire: 'All Repertoire',
      white: 'White',
      whiteRepertoire: 'White Repertoire',
      black: 'Black',
      blackDefenses: 'Black Defenses',
      traps: 'Traps',
      endgames: 'Endgames',
      beginner: 'Beginner',
      allLevels: 'All Levels',
      allEco: 'All ECO (A–E)',
    },
    ecoVolumes: {
      A: 'A · Flank & Irregular',
      B: 'B · Semi-Open (1. e4)',
      C: 'C · Open & French',
      D: 'D · Closed (1. d4 d5)',
      E: 'E · Indian Defenses',
    },
    sides: {
      White: 'White',
      Black: 'Black',
    },
    difficulties: {
      Beginner: 'Beginner',
      Intermediate: 'Intermediate',
      Advanced: 'Advanced',
    },
    categories: {
      'White Repertoire': 'White Repertoire',
      'Black Defenses': 'Black Defenses',
      'Tactical Traps': 'Tactical Traps',
      'Endgames from Openings': 'Endgames',
    },
    explorer: {
      title: 'Opening Explorer',
      subtitle:
        'Every major ECO volume covered with selectable starting variations. Filter by side, difficulty, or ECO group to study or train any line.',
      searchPlaceholder: 'Search opening, ECO, or variation...',
      emptyTitle: 'No openings match those filters',
      emptyDesc: 'Try clearing your search term or switching repertoire categories.',
      resetFilters: 'Reset Filters',
      featured: 'Featured',
      lines: 'variations',
      plies: 'plies',
      newLabel: 'New',
      bestLabel: 'best',
      dueLabel: 'Due',
      study: 'Study',
      train: 'Train',
      showingCount: 'Showing',
    },
    workspace: {
      backToExplorer: 'Back to Explorer',
      studyMode: 'Study Mode',
      trainerMode: 'Trainer Mode',
      walnut: 'Smoked Walnut',
      marble: 'Nero Marble',
      obsidian: 'Obsidian Slate',
      arrows: 'Arrows',
      flip: 'Flip',
      legendMain: 'Main line',
      legendAlt: 'Alternative',
      legendTrap: 'Trap / Warning',
      rightDragHint: 'Right-drag squares to draw arrows',
      auto: 'Auto',
      pause: 'Pause',
      variationsTitle: 'Starting Variations',
      openingOverview: 'Opening Overview',
      whyMove: 'Why',
      alternativeLabel: 'Alternative',
      returnMainLine: 'Return to main line',
      trapWarning: 'Trap Warning',
      exploreAlternative: 'Explore alternative reply',
      moveTree: 'Move Tree',
      plansStructure: 'Plans & Structure',
      keyPlans: 'Key Middlegame Plans',
      pawnStructure: 'Pawn Structure',
      practiceInTrainer: 'Practice This Variation in Trainer',
      streak: 'Current streak',
      accuracy: 'Accuracy',
      progress: 'Progress',
      lineCompleted: 'Line Completed',
      completedSummary: 'You finished the drill with',
      nextReviewToday: 'Next review scheduled for today.',
      nextReviewDays: 'Next review in',
      practiceAgain: 'Practice Again',
      nextOpening: 'Next Opening',
      playingAs: 'Playing as',
      opponentMoving: 'Opponent moving...',
      retryMove: 'Retry move',
      yourTurn: 'Your turn',
      best: 'Best',
      hintLabel: 'Hint: Move the piece from',
      showHint: 'Show Hint',
      restart: 'Restart',
      movesPlayed: 'Moves Played So Far',
      firstMovePrompt: 'Make your first move directly on the board to begin the drill.',
      playWhiteStart: "Play White's opening move to begin.",
      waitBlackStart: "Wait for White's move, then respond as Black.",
      opponentPlayed: 'Opponent played',
      findContinuation: 'Find the best continuation for',
      correctMove: 'Correct',
      wrongMove: 'deviates from this variation.',
      tryAgainHint: 'Try again or request a hint.',
      board3dHint: 'Drag to orbit · Click piece to move',
      hideCamera: 'Hide camera',
      camera: 'Camera',
      camTop: 'Classic Top',
      camBroadcast: 'Broadcast',
      camDramatic: 'Dramatic',
      orbit: 'Orbit',
      webglUnavailable: '3D Viewport Unavailable',
      switchTo2d: 'Switch to 2D Board',
    },
    admin: {
      backToAcademy: 'Back to Academy',
      unlockTitle: 'Admin Content Studio',
      unlockDesc:
        'Enter your local studio PIN to manage openings, variations, coaching notes, banners, and JSON/PGN backups.',
      pinLabel: 'Studio PIN',
      demoDefault: 'demo default: 1234',
      pinPlaceholder: 'Enter 4-digit PIN',
      pinError: 'Incorrect PIN. Demo default is 1234.',
      unlockBtn: 'Unlock Studio',
      quickDemo: 'Quick Demo',
      title: 'Content Management',
      subtitle:
        'Add openings, edit move-by-move coaching notes, update banners, or export backups—saved locally and ready for Supabase sync.',
      lock: 'Lock',
      tabOpenings: 'Openings',
      tabBanner: 'Seasonal Banner',
      tabBackup: 'Import / Export',
      storedCount: 'openings stored locally',
      newOpening: 'New Opening',
      colOpening: 'Opening',
      colEco: 'ECO',
      colSide: 'Side',
      colLevel: 'Level',
      colMoves: 'Moves',
      colActions: 'Actions',
      confirm: 'Confirm',
      cancel: 'Cancel',
      saveOpening: 'Save Opening',
      saveBanner: 'Save Banner',
      visible: 'Visible',
      exportTitle: 'Export Repertoire Backup',
      exportDesc:
        'Download all openings, variations, coaching notes, banners, and spaced repetition records as JSON.',
      downloadJson: 'Download JSON Backup',
      importTitle: 'Import JSON Backup or PGN File',
      importDesc: 'Every imported move is legally verified via chess.js before saving.',
      chooseFile: 'Choose File',
      validateImport: 'Validate & Import JSON',
      restoreTitle: 'Restore Full Academy Library',
      restoreDesc: 'Reverts openings and banners to the full seeded catalog (38 openings).',
      resetDefaults: 'Reset to Defaults',
    },
    bannerFallback: {
      label: 'Winter Study Series',
      headline: 'Master the First Twelve Moves',
      subtext:
        'Focused opening lines annotated with concrete plans, pawn structures, and tactical warnings—ready for both quiet study and spaced repetition drills.',
      ctaText: 'Study Italian Game',
    },
  },
  ru: {
    brand: 'Академия Дебютов',
    nav: {
      explorer: 'Каталог',
      trainer: 'Тренажёр',
      endgames: 'Эндшпили',
      admin: 'Админ',
      startTraining: 'Начать тренировку',
      manageContent: 'Управление',
      repertoire: 'Репертуар',
    },
    hero: {
      eyebrow: 'Полная энциклопедия дебютов ECO',
      headline: 'Играйте каждый дебют с уверенностью.',
      subtext:
        'Изучайте все основные шахматные дебюты от A00 до E99 со всеми начальными вариантами, планами игры и интервальными тренировками на 2D и 3D досках.',
      explorePrefix: 'Открыть',
      filterPrompt: 'Быстрый переход к разделу репертуара',
      pause: 'Пауза',
      play: 'Старт',
      openLine: 'Изучить линию',
      start: 'Начало',
      startingPosition: 'Начальная позиция',
      stats: {
        openings: 'Дебютных систем',
        variations: 'Вариантов начала',
        readyReview: 'Готово к повтору',
        accuracy: 'Точность',
        mastered: 'Освоено',
        bestStreak: 'рекорд серии',
      },
    },
    filters: {
      allLines: 'Все линии',
      allRepertoire: 'Весь репертуар',
      white: 'Белые',
      whiteRepertoire: 'За белых',
      black: 'Чёрные',
      blackDefenses: 'За чёрных',
      traps: 'Ловушки',
      endgames: 'Эндшпили',
      beginner: 'Новичок',
      allLevels: 'Все уровни',
      allEco: 'Все ECO (A–E)',
    },
    ecoVolumes: {
      A: 'A · Фланговые и редкие',
      B: 'B · Полуоткрытые (1. e4)',
      C: 'C · Открытые и Французская',
      D: 'D · Закрытые (1. d4 d5)',
      E: 'E · Индийские защиты',
    },
    sides: {
      White: 'Белые',
      Black: 'Чёрные',
    },
    difficulties: {
      Beginner: 'Новичок',
      Intermediate: 'Средний',
      Advanced: 'Продвинутый',
    },
    categories: {
      'White Repertoire': 'Репертуар белых',
      'Black Defenses': 'Защита чёрных',
      'Tactical Traps': 'Тактические ловушки',
      'Endgames from Openings': 'Эндшпили',
    },
    explorer: {
      title: 'Каталог дебютов',
      subtitle:
        'Все тома ECO с выбором начальных вариантов. Фильтруйте по цвету, сложности или коду ECO, чтобы изучать или тренировать любую линию.',
      searchPlaceholder: 'Поиск дебюта, ECO или варианта...',
      emptyTitle: 'По фильтрам ничего не найдено',
      emptyDesc: 'Попробуйте очистить поиск или выбрать другую категорию.',
      resetFilters: 'Сбросить фильтры',
      featured: 'Выбор дня',
      lines: 'вар.',
      plies: 'полух.',
      newLabel: 'Новый',
      bestLabel: 'лучший',
      dueLabel: 'Повтор',
      study: 'Изучать',
      train: 'Тренировка',
      showingCount: 'Показано',
    },
    workspace: {
      backToExplorer: 'Назад к каталогу',
      studyMode: 'Обучение',
      trainerMode: 'Тренажёр',
      walnut: 'Тёмный орех',
      marble: 'Чёрный мрамор',
      obsidian: 'Обсидиан',
      arrows: 'Стрелки',
      flip: 'Повернуть',
      legendMain: 'Главная линия',
      legendAlt: 'Альтернатива',
      legendTrap: 'Ловушка / риск',
      rightDragHint: 'Правая кнопка мыши — стрелки',
      auto: 'Авто',
      pause: 'Пауза',
      variationsTitle: 'Начальные варианты',
      openingOverview: 'Обзор дебюта',
      whyMove: 'Почему',
      alternativeLabel: 'Альтернатива',
      returnMainLine: 'Вернуться к главной линии',
      trapWarning: 'Осторожно: ловушка',
      exploreAlternative: 'Посмотреть альтернативный ответ',
      moveTree: 'Ходы',
      plansStructure: 'Планы и структура',
      keyPlans: 'Ключевые планы миттельшпиля',
      pawnStructure: 'Пешечная структура',
      practiceInTrainer: 'Отработать вариант в тренажёре',
      streak: 'Текущая серия',
      accuracy: 'Точность',
      progress: 'Прогресс',
      lineCompleted: 'Вариант завершён',
      completedSummary: 'Тренировка завершена с точностью',
      nextReviewToday: 'Следующее повторение назначено на сегодня.',
      nextReviewDays: 'Следующее повторение через',
      practiceAgain: 'Повторить',
      nextOpening: 'Следующий дебют',
      playingAs: 'Играете за',
      opponentMoving: 'Ход соперника...',
      retryMove: 'Попробуйте ещё раз',
      yourTurn: 'Ваш ход',
      best: 'Рекорд',
      hintLabel: 'Подсказка: походите фигурой с',
      showHint: 'Подсказка',
      restart: 'Сначала',
      movesPlayed: 'Сыгранные ходы',
      firstMovePrompt: 'Сделайте первый ход прямо на доске.',
      playWhiteStart: 'Сделайте первый ход белыми.',
      waitBlackStart: 'Дождитесь хода белых и ответьте чёрными.',
      opponentPlayed: 'Соперник сыграл',
      findContinuation: 'Найдите лучшее продолжение за',
      correctMove: 'Верно',
      wrongMove: 'отклоняется от выбранного варианта.',
      tryAgainHint: 'Попробуйте снова или откройте подсказку.',
      board3dHint: 'Тяните для вращения · Клик для хода',
      hideCamera: 'Скрыть камеру',
      camera: 'Камера',
      camTop: 'Сверху',
      camBroadcast: 'Трансляция',
      camDramatic: 'Драматичный',
      orbit: 'Вращение',
      webglUnavailable: '3D-вид недоступен',
      switchTo2d: 'Перейти на 2D доску',
    },
    admin: {
      backToAcademy: 'Назад в академию',
      unlockTitle: 'Панель управления',
      unlockDesc:
        'Введите локальный PIN-код для управления дебютами, вариантами, заметками, баннерами и резервными копиями.',
      pinLabel: 'PIN студии',
      demoDefault: 'демо по умолчанию: 1234',
      pinPlaceholder: 'Введите 4-значный PIN',
      pinError: 'Неверный PIN. По умолчанию: 1234.',
      unlockBtn: 'Открыть панель',
      quickDemo: 'Быстрый вход',
      title: 'Управление контентом',
      subtitle:
        'Добавляйте дебюты, редактируйте комментарии к ходам, баннеры и экспортируйте JSON/PGN копии.',
      lock: 'Заблокировать',
      tabOpenings: 'Дебюты',
      tabBanner: 'Сезонный баннер',
      tabBackup: 'Импорт / Экспорт',
      storedCount: 'дебютов сохранено локально',
      newOpening: 'Новый дебют',
      colOpening: 'Дебют',
      colEco: 'ECO',
      colSide: 'Цвет',
      colLevel: 'Уровень',
      colMoves: 'Ходы',
      colActions: 'Действия',
      confirm: 'Удалить',
      cancel: 'Отмена',
      saveOpening: 'Сохранить дебют',
      saveBanner: 'Сохранить баннер',
      visible: 'Показывать',
      exportTitle: 'Экспорт резервной копии',
      exportDesc: 'Скачайте все дебюты, варианты и статистику тренировок в JSON.',
      downloadJson: 'Скачать JSON',
      importTitle: 'Импорт JSON или PGN файла',
      importDesc: 'Каждый импортированный ход проверяется через chess.js.',
      chooseFile: 'Выбрать файл',
      validateImport: 'Проверить и импортировать',
      restoreTitle: 'Восстановить полную библиотеку',
      restoreDesc: 'Вернёт все 38 дебютов и баннер по умолчанию.',
      resetDefaults: 'Сбросить к стандарту',
    },
    bannerFallback: {
      label: 'Зимняя серия изучения',
      headline: 'Освойте первые двенадцать ходов',
      subtext:
        'Выверенные дебютные линии с планами игры, пешечными структурами и тактическими предупреждениями.',
      ctaText: 'Изучить Итальянскую партию',
    },
  },
  ky: {
    brand: 'Шахмат Дебюттары',
    nav: {
      explorer: 'Каталог',
      trainer: 'Машыгуу',
      endgames: 'Эндшпилдер',
      admin: 'Башкаруу',
      startTraining: 'Машыгууну баштоо',
      manageContent: 'Контентти башкаруу',
      repertoire: 'Репертуар',
    },
    hero: {
      eyebrow: 'Толук ECO дебют энциклопедиясы',
      headline: 'Ар бир дебютту ишенимдүү ойноңуз.',
      subtext:
        'A00дон E99га чейинки бардык негизги шахмат дебюттарын, алардын ар бир башталуучу түрүн, пландарын жана 2D/3D тактада машыгууларын үйрөнүңүз.',
      explorePrefix: 'Ачуу:',
      filterPrompt: 'Керектүү багытты тез тандаңыз',
      pause: 'Токтотуу',
      play: 'Ойнотуу',
      openLine: 'Сызыкты ачуу',
      start: 'Башы',
      startingPosition: 'Баштапкы абал',
      stats: {
        openings: 'Дебют түрлөрү',
        variations: 'Башталуучу варианттар',
        readyReview: 'Кайталоого даяр',
        accuracy: 'Тактык',
        mastered: 'Өздөштүрүлдү',
        bestStreak: 'эң мыкты серия',
      },
    },
    filters: {
      allLines: 'Баары',
      allRepertoire: 'Бардык репертуар',
      white: 'Актар',
      whiteRepertoire: 'Актар үчүн',
      black: 'Каралар',
      blackDefenses: 'Каралар үчүн',
      traps: 'Тузактар',
      endgames: 'Эндшпилдер',
      beginner: 'Жаңы баштаган',
      allLevels: 'Бардык деңгээлдер',
      allEco: 'Бардык ECO (A–E)',
    },
    ecoVolumes: {
      A: 'A · Каптал жана сейрек',
      B: 'B · Жарым ачык (1. e4)',
      C: 'C · Ачык жана Француз',
      D: 'D · Жабык (1. d4 d5)',
      E: 'E · Индия коргонуулары',
    },
    sides: {
      White: 'Актар',
      Black: 'Каралар',
    },
    difficulties: {
      Beginner: 'Башталгыч',
      Intermediate: 'Орточо',
      Advanced: 'Жогорку',
    },
    categories: {
      'White Repertoire': 'Актардын репертуары',
      'Black Defenses': 'Каралардын коргонуусу',
      'Tactical Traps': 'Тактикалык тузактар',
      'Endgames from Openings': 'Эндшпилдер',
    },
    explorer: {
      title: 'Дебюттар каталогу',
      subtitle:
        'Бардык ECO топтору жана алардын ар бир башталуучу варианттары камтылган. Түсү, деңгээли же ECO боюнча чыпкалап үйрөнүңүз.',
      searchPlaceholder: 'Дебют, ECO же вариант издөө...',
      emptyTitle: 'Бул чыпкалар боюнча дебют табылган жок',
      emptyDesc: 'Издөө сөзүн тазалап же башка категорияны тандап көрүңүз.',
      resetFilters: 'Чыпкаларды тазалоо',
      featured: 'Тандалган',
      lines: 'вариант',
      plies: 'жүрүш',
      newLabel: 'Жаңы',
      bestLabel: 'эң мыкты',
      dueLabel: 'Кайталоо',
      study: 'Үйрөнүү',
      train: 'Машыгуу',
      showingCount: 'Көрсөтүлүүдө:',
    },
    workspace: {
      backToExplorer: 'Каталогго кайтуу',
      studyMode: 'Үйрөнүү',
      trainerMode: 'Машыгуу',
      walnut: 'Кара жаңгак',
      marble: 'Кара мрамор',
      obsidian: 'Обсидиан',
      arrows: 'Жебелер',
      flip: 'Айлантуу',
      legendMain: 'Негизги сызык',
      legendAlt: 'Альтернатива',
      legendTrap: 'Тузак / эскертүү',
      rightDragHint: 'Оң баскыч менен жебе чийиңиз',
      auto: 'Авто',
      pause: 'Токтотуу',
      variationsTitle: 'Башталуучу варианттар',
      openingOverview: 'Дебютка сереп',
      whyMove: 'Эмнеге',
      alternativeLabel: 'Альтернатива',
      returnMainLine: 'Негизги сызыкка кайтуу',
      trapWarning: 'Тузак эскертүүсү',
      exploreAlternative: 'Башка жоопту көрүү',
      moveTree: 'Жүрүштөр',
      plansStructure: 'Пландар жана түзүлүш',
      keyPlans: 'Негизги пландар',
      pawnStructure: 'Пешка түзүлүшү',
      practiceInTrainer: 'Бул вариантты машыгууда бышыктоо',
      streak: 'Серия',
      accuracy: 'Тактык',
      progress: 'Жүрүш',
      lineCompleted: 'Вариант аяктады',
      completedSummary: 'Машыгуу тактыгы:',
      nextReviewToday: 'Кийинки кайталоо бүгүнгө белгиленди.',
      nextReviewDays: 'Кийинки кайталоо:',
      practiceAgain: 'Кайра машыгуу',
      nextOpening: 'Кийинки дебют',
      playingAs: 'Сиздин түсүңүз:',
      opponentMoving: 'Атаандаш жүрүп жатат...',
      retryMove: 'Кайра аракет кылыңыз',
      yourTurn: 'Сиздин кезек',
      best: 'Мыкты',
      hintLabel: 'Жардам: фигураны жылдырыңыз',
      showHint: 'Жардам',
      restart: 'Башынан',
      movesPlayed: 'Ойнолгон жүрүштөр',
      firstMovePrompt: 'Машыгууну баштоо үчүн тактада биринчи жүрүш жасаңыз.',
      playWhiteStart: 'Баштоо үчүн актардын биринчи жүрүшүн жасаңыз.',
      waitBlackStart: 'Актардын жүрүшүн күтүп, каралар менен жооп бериңиз.',
      opponentPlayed: 'Атаандаш ойноду:',
      findContinuation: 'Эң туура улантууну табыңыз:',
      correctMove: 'Туура',
      wrongMove: 'бул варианттан четтейт.',
      tryAgainHint: 'Кайра аракет кылыңыз же жардам алыңыз.',
      board3dHint: 'Айлантуу үчүн сүйрөңүз · Жүрүш үчүн басыңыз',
      hideCamera: 'Камераны жашыруу',
      camera: 'Камера',
      camTop: 'Үстүнөн',
      camBroadcast: 'Эфир',
      camDramatic: 'Капталдан',
      orbit: 'Айлантуу',
      webglUnavailable: '3D көрүнүш жеткиликсиз',
      switchTo2d: '2D тактага өтүү',
    },
    admin: {
      backToAcademy: 'Академияга кайтуу',
      unlockTitle: 'Башкаруу панели',
      unlockDesc:
        'Дебюттарды, варианттарды, кеңештерди, баннерлерди жана JSON/PGN көчүрмөлөрүн башкаруу үчүн PIN-кодду киргизиңиз.',
      pinLabel: 'PIN код',
      demoDefault: 'демо: 1234',
      pinPlaceholder: '4 орундуу PIN',
      pinError: 'PIN туура эмес. Демо код: 1234.',
      unlockBtn: 'Панелди ачуу',
      quickDemo: 'Тез кирүү',
      title: 'Контентти башкаруу',
      subtitle:
        'Дебюттарды кошуңуз, жүрүштөрдүн түшүндүрмөлөрүн, баннерлерди өзгөртүңүз же көчүрмө сактаңыз.',
      lock: 'Бекитүү',
      tabOpenings: 'Дебюттар',
      tabBanner: 'Баннер',
      tabBackup: 'Импорт / Экспорт',
      storedCount: 'дебют сакталган',
      newOpening: 'Жаңы дебют',
      colOpening: 'Дебют',
      colEco: 'ECO',
      colSide: 'Түс',
      colLevel: 'Деңгээл',
      colMoves: 'Жүрүш',
      colActions: 'Аракет',
      confirm: 'Ырастоо',
      cancel: 'Жокко чыгаруу',
      saveOpening: 'Сактоо',
      saveBanner: 'Баннерди сактоо',
      visible: 'Көрсөтүү',
      exportTitle: 'Көчүрмөнү жүктөө',
      exportDesc: 'Бардык дебюттарды, варианттарды жана статистиканы JSON катары жүктөп алыңыз.',
      downloadJson: 'JSON жүктөө',
      importTitle: 'JSON же PGN файл жүктөө',
      importDesc: 'Ар бир жүрүш chess.js аркылуу мыйзамдуулукка текшерилет.',
      chooseFile: 'Файл тандоо',
      validateImport: 'Текшерип импорттоо',
      restoreTitle: 'Толук базаны калыбына келтирүү',
      restoreDesc: 'Баштапкы 38 дебютту жана баннерди кайтарат.',
      resetDefaults: 'Баштапкы абалга',
    },
    bannerFallback: {
      label: 'Кышкы окуу сериясы',
      headline: 'Алгачкы он эки жүрүштү мыкты үйрөнүңүз',
      subtext:
        'Пландар, пешка түзүлүштөрү жана тактикалык эскертүүлөр менен толукталган дебют сызыктары.',
      ctaText: 'Италия оюнун ачуу',
    },
  },
};

export function getOpeningTitle(op: Opening, lang: Language): string {
  if (lang === 'ru' && op.titleRu) return op.titleRu;
  if (lang === 'ky' && op.titleKy) return op.titleKy;
  return op.title;
}

export function getOpeningDescription(op: Opening, lang: Language): string {
  if (lang === 'ru' && op.descriptionRu) return op.descriptionRu;
  if (lang === 'ky' && op.descriptionKy) return op.descriptionKy;
  return op.description;
}

export function getVariationName(v: OpeningVariation, lang: Language): string {
  if (lang === 'ru' && v.nameRu) return v.nameRu;
  if (lang === 'ky' && v.nameKy) return v.nameKy;
  return v.name;
}

export function getVariationDescription(v: OpeningVariation, lang: Language): string {
  if (lang === 'ru' && v.descriptionRu) return v.descriptionRu;
  if (lang === 'ky' && v.descriptionKy) return v.descriptionKy;
  return v.description ?? '';
}

export function getOpeningVariations(op: Opening): OpeningVariation[] {
  if (op.variations && op.variations.length > 0) {
    return op.variations;
  }
  return [
    {
      id: `${op.id}-main`,
      name: 'Main Line',
      nameRu: 'Главная линия',
      nameKy: 'Негизги сызык',
      eco: op.eco,
      description: op.description,
      descriptionRu: op.descriptionRu,
      descriptionKy: op.descriptionKy,
      moves: op.moves,
    },
  ];
}
