import { OpeningCourse } from './types';

export const CLOSED_SICILIAN_COURSE: OpeningCourse = {
  id: 'closed-sicilian',
  eco: 'B23–B26',
  title: {
    ar: 'الصقلي المغلق',
    en: 'Closed Sicilian',
  },
  subtitle: {
    ar: '1. e4 c5 2. Nc3 — ذخيرة متكاملة بالأسود',
    en: '1. e4 c5 2. Nc3 — Complete Black Repertoire',
  },
  userColor: 'black',
  coachWelcome: {
    greeting: {
      ar: 'أهلاً بك في الصقلي المغلق باللون الأسود!',
      en: 'Welcome to the Closed Sicilian for Black!',
    },
    coreIdea: {
      ar: 'فكرته إحكام السيطرة على مربع d4 عبر الفيانشيتو (Bg7) أو الضربات المركزية المضادة (e5 / d5) مع هجوم نشط في جناح الوزير.',
      en: 'Its core idea is clamping down on d4 via a dark-squared fianchetto (Bg7) or central counter-strikes (e5 / d5) paired with active queenside counterplay.',
    },
  },
  roots: [
    {
      id: 'cs-1-e4',
      uci: 'e2e4',
      san: 'e4',
      style: 'balanced',
      explanation: {
        ar: 'يحتل الأبيض الوسط ويفتح الطريق أمام الوزير والفيل الأبيض.',
        en: 'White claims central space and opens lines for the queen and light-squared bishop.',
      },
      children: [
        {
          id: 'cs-1-c5',
          uci: 'c7c5',
          san: 'c5',
          style: 'balanced',
          explanation: {
            ar: 'الدفاع الصقلي: تحارب على مربع d4 بشكل غير متماثل لتخلق فرصاً هجومية قوية.',
            en: 'The Sicilian Defense: fight asymmetrically for d4 to create dynamic winning chances.',
          },
          quizHint: {
            ar: 'ادفع بيدق الجناح لتدخل الدفاع الصقلي وتضغط على الوسط بشكل غير متماثل.',
            en: 'Push your wing pawn to enter the Sicilian and fight asymmetrically for the center.',
          },
          children: [
            {
              id: 'cs-2-nc3',
              uci: 'b1c3',
              san: 'Nc3',
              style: 'positional',
              explanation: {
                ar: 'يدخل الأبيض في الصقلي المغلق، مفضلاً البناء الهادئ بدلاً من فتح الوسط مبكراً بـ d4.',
                en: 'White enters the Closed Sicilian, preferring a controlled buildup over an immediate d4 break.',
              },
              children: [
                {
                  id: 'cs-2-nc6',
                  uci: 'b8c6',
                  san: 'Nc6',
                  style: 'balanced',
                  explanation: {
                    ar: 'أفضل وأمرن رد: يطوّر الحصان ويسيطر على مربعي d4 و e5 بانتظار خطة الأبيض.',
                    en: 'The most flexible reply: develops naturally and controls d4 and e5 while keeping options open.',
                  },
                  quizHint: {
                    ar: 'طوّر الحصان في جناح الوزير للسيطرة على المربعات المركزية.',
                    en: 'Develop your queenside knight to contest the central squares.',
                  },
                  children: [
                    // =======================================================
                    // BRANCH 1: 3. g3 (Traditional Fianchetto Closed Sicilian)
                    // =======================================================
                    {
                      id: 'cs-3-g3',
                      uci: 'g2g3',
                      san: 'g3',
                      style: 'positional',
                      explanation: {
                        ar: 'التفريعة الكلاسيكية: يجهّز الأبيض فيانشيتو الفيل g2 ليبني ضغطاً على الوسط وجناح الملك.',
                        en: 'The classical Closed Sicilian: White prepares to fianchetto on g2 and build kingside pressure.',
                      },
                      children: [
                        {
                          id: 'cs-3-g3-g6',
                          uci: 'g7g6',
                          san: 'g6',
                          style: 'balanced',
                          explanation: {
                            ar: 'تقابل الأبيض بالفيانشيتو لتنافسه مباشرة على الوتر الطويل ومربع d4.',
                            en: 'Match White with a fianchetto to fight directly for the long dark diagonal and d4.',
                          },
                          quizHint: {
                            ar: 'مهّد لفتح الوتر الطويل لتطوير الفيل الأسود بأسلوب الفيانشيتو.',
                            en: 'Prepare to fianchetto your dark-squared bishop along the long diagonal.',
                          },
                          children: [
                            {
                              id: 'cs-4-bg2',
                              uci: 'f1g2',
                              san: 'Bg2',
                              style: 'positional',
                              explanation: {
                                ar: 'يضع الأبيض فيله على الوتر الطويل لدعم بيدق e4 ومراقبة d5.',
                                en: 'White places the bishop on the long diagonal supporting e4 and eyeing d5.',
                              },
                              children: [
                                {
                                  id: 'cs-4-bg7',
                                  uci: 'f8g7',
                                  san: 'Bg7',
                                  style: 'positional',
                                  explanation: {
                                    ar: 'يسيطر الفيل الأسود على الوتر h8-a1 ويفرض رقابة صارمة على d4.',
                                    en: 'The dark-squared bishop seizes the h8-a1 diagonal and clamps down on d4.',
                                  },
                                  quizHint: {
                                    ar: 'طوّر الفيل إلى الوتر الطويل للضغط على الوسط وجناح الوزير.',
                                    en: 'Place your dark-squared bishop on the long diagonal to pressure the center.',
                                  },
                                  children: [
                                    {
                                      id: 'cs-5-d3',
                                      uci: 'd2d3',
                                      san: 'd3',
                                      style: 'solid',
                                      explanation: {
                                        ar: 'يدعم الأبيض بيدق e4 ويفتح الوتر أمام فيل المربعات السوداء c1.',
                                        en: 'White reinforces e4 and opens the diagonal for the dark-squared bishop.',
                                      },
                                      children: [
                                        {
                                          id: 'cs-5-d6',
                                          uci: 'd7d6',
                                          san: 'd6',
                                          style: 'solid',
                                          explanation: {
                                            ar: 'يثبّت الأسود مربع e5 ويفتح الطريق لتطوير فيله الأبيض c8.',
                                            en: 'Black secures e5 and opens the diagonal for the light-squared bishop.',
                                          },
                                          quizHint: {
                                            ar: 'ثبّت وسطك بيدقياً وافتح الطريق لتطوير الفيل الفاتح.',
                                            en: 'Stabilize your center with a pawn move and open a path for your light-squared bishop.',
                                          },
                                          children: [
                                            {
                                              id: 'cs-6-f4',
                                              uci: 'f2f4',
                                              san: 'f4',
                                              style: 'aggressive',
                                              explanation: {
                                                ar: 'يبدأ الأبيض خطته الهجومية في جناح الملك تمهيداً لدفعة f5 لاحقاً.',
                                                en: 'White launches the kingside pawn expansion, aiming for a future f5 push.',
                                              },
                                              children: [
                                                // BLACK BRANCHING POINT #1 (after 6. f4): 6... e5 vs 6... e6
                                                {
                                                  id: 'cs-6-e5',
                                                  uci: 'e7e5',
                                                  san: 'e5',
                                                  style: 'aggressive',
                                                  explanation: {
                                                    ar: 'نظام بوتفينيك: يوقف تقدم f5 فوراً ويضع حجر الأساس لاحتلال مربع d4.',
                                                    en: 'Botvinnik System: halts f5 immediately and sets up a powerful grip on the d4 square.',
                                                  },
                                                  branchChoiceSummary: {
                                                    ar: 'هجومية (نظام بوتفينيك): تمنع تقدم f5 فوراً وتقاتل للاستحواذ على مربع الارتكاز المركزي d4.',
                                                    en: 'Aggressive (Botvinnik System): Stops f5 in its tracks and fights to seize the central d4 outpost.',
                                                  },
                                                  quizHint: {
                                                    ar: 'أوقف تقدم بيدق جناح الملك لدى الخصم بضربة بيدقية مباشرة في الوسط.',
                                                    en: 'Stop White’s kingside pawn advance by striking directly in the center.',
                                                  },
                                                  children: [
                                                    {
                                                      id: 'cs-7-nf3-bot',
                                                      uci: 'g1f3',
                                                      san: 'Nf3',
                                                      style: 'balanced',
                                                      explanation: {
                                                        ar: 'يطوّر الأبيض حصانه نحو الوسط ويحضّر للتبييت القصير.',
                                                        en: 'White develops the kingside knight and prepares short castling.',
                                                      },
                                                      children: [
                                                        {
                                                          id: 'cs-7-nge7-bot',
                                                          uci: 'g8e7',
                                                          san: 'Nge7',
                                                          style: 'positional',
                                                          explanation: {
                                                            ar: 'يتطور الحصان دون سد طريق الفيل g7 أو بيدق f7، محافظاً على مرونة كاملة.',
                                                            en: 'Develops the knight without blocking the g7 bishop or the f-pawn, keeping full flexibility.',
                                                          },
                                                          quizHint: {
                                                            ar: 'طوّر حصان جناح الملك دون إغلاق وتر فيل الفيانشيتو.',
                                                            en: 'Develop your kingside knight without blocking your fianchettoed bishop.',
                                                          },
                                                          children: [
                                                            {
                                                              id: 'cs-8-oo-w-bot',
                                                              uci: 'e1g1',
                                                              san: 'O-O',
                                                              style: 'solid',
                                                              explanation: {
                                                                ar: 'يبيّت الأبيض لحماية ملكه وتجهيز رخه على عمود f.',
                                                                en: 'White castles kingside to safeguard the king and activate the rook on the f-file.',
                                                              },
                                                              children: [
                                                                {
                                                                  id: 'cs-8-oo-b-bot',
                                                                  uci: 'e8g8',
                                                                  san: 'O-O',
                                                                  style: 'solid',
                                                                  explanation: {
                                                                    ar: 'يؤمّن الأسود ملكه بالكامل قبل بدء الضغط التكتيكي في الوسط.',
                                                                    en: 'Black completes king safety before launching active central play.',
                                                                  },
                                                                  quizHint: {
                                                                    ar: 'أمّن ملكك بالتبييت القصير وأشرك الرخ في اللعب.',
                                                                    en: 'Tuck your king away safely by castling kingside.',
                                                                  },
                                                                  children: [
                                                                    {
                                                                      id: 'cs-9-be3-bot',
                                                                      uci: 'c1e3',
                                                                      san: 'Be3',
                                                                      style: 'balanced',
                                                                      explanation: {
                                                                        ar: 'يطوّر الأبيض فيله ويراقب مربع d4 لمنع تغلغل قطع الأسود.',
                                                                        en: 'White develops the bishop and contests the critical d4 square.',
                                                                      },
                                                                      children: [
                                                                        {
                                                                          id: 'cs-9-nd4-bot',
                                                                          uci: 'c6d4',
                                                                          san: 'Nd4',
                                                                          style: 'aggressive',
                                                                          explanation: {
                                                                            ar: 'النقلة المفتاحية! يقفز الحصان إلى مربع ارتكاز محصّن بثلاث قطع ويفرض إيقاع الأسود.',
                                                                            en: 'The key move! The knight leaps into a rock-solid central outpost backed by three defenders.',
                                                                          },
                                                                          quizHint: {
                                                                            ar: 'اقفز بحصانك المتطور لاحتلال مربع الارتكاز القوي في قلب الوسط.',
                                                                            en: 'Leap with your developed knight to occupy the strong central outpost.',
                                                                          },
                                                                          lineMeta: {
                                                                            lineId: 'closed-sicilian-g3-botvinnik',
                                                                            title: {
                                                                              ar: 'تفريعة الفيانشيتو 3. g3 — نظام بوتفينيك الهجومي (6... e5)',
                                                                              en: '3. g3 Fianchetto — Botvinnik Counter-Strike (6... e5)',
                                                                            },
                                                                            whiteSystemLabel: {
                                                                              ar: '3. g3 الفيانشيتو',
                                                                              en: '3. g3 Fianchetto',
                                                                            },
                                                                            blackStyle: 'aggressive',
                                                                            summary: {
                                                                              ar: 'إيقاف هجوم الأبيض مبكراً بـ 6... e5 وزرع حصان قوي في مربع الارتكاز 9... Nd4.',
                                                                              en: 'Halt White’s kingside play with 6... e5 and plant a dominant outpost knight on 9... Nd4.',
                                                                            },
                                                                          },
                                                                        },
                                                                      ],
                                                                    },
                                                                  ],
                                                                },
                                                              ],
                                                            },
                                                          ],
                                                        },
                                                      ],
                                                    },
                                                  ],
                                                },
                                                {
                                                  id: 'cs-6-e6',
                                                  uci: 'e7e6',
                                                  san: 'e6',
                                                  style: 'balanced',
                                                  explanation: {
                                                    ar: 'نظام سميسلوف: يُبقي وتر الفيل g7 مفتوحاً بالكامل ويحمي d5 تمهيداً للعب جناح الوزير.',
                                                    en: 'Smyslov Setup: keeps the g7 diagonal wide open and guards d5 while preparing queenside play.',
                                                  },
                                                  branchChoiceSummary: {
                                                    ar: 'متوازنة (نظام سميسلوف): تُبقي وتر الفيل g7 مفتوحاً وتمهّد لهجوم مضاد في جناح الوزير عبر Rb8 و b5.',
                                                    en: 'Balanced (Smyslov Setup): Keeps the Bg7 diagonal wide open and prepares queenside counterplay with Rb8 and b5.',
                                                  },
                                                  quizHint: {
                                                    ar: 'حافظ على وتر فيل الفيانشيتو مفتوحاً مع تأمين مربع مركزي بخطوة بيدقية هادئة.',
                                                    en: 'Keep your fianchettoed bishop’s diagonal open with a quiet central pawn step.',
                                                  },
                                                  children: [
                                                    {
                                                      id: 'cs-7-nf3-smy',
                                                      uci: 'g1f3',
                                                      san: 'Nf3',
                                                      style: 'balanced',
                                                      explanation: {
                                                        ar: 'ينشر الأبيض حصان جناح الملك استعداداً للتبييت والهجوم.',
                                                        en: 'White develops the kingside knight in preparation for castling.',
                                                      },
                                                      children: [
                                                        {
                                                          id: 'cs-7-nge7-smy',
                                                          uci: 'g8e7',
                                                          san: 'Nge7',
                                                          style: 'balanced',
                                                          explanation: {
                                                            ar: 'يتطور الحصان بمرونة لدعم دفعة d5 مستقبلاً دون إعاقة الفيل g7.',
                                                            en: 'Develops flexibly to support a future d5 break without obstructing Bg7.',
                                                          },
                                                          quizHint: {
                                                            ar: 'طوّر حصان جناح الملك بمرونة دون سد طريق فيل الفيانشيتو.',
                                                            en: 'Develop your kingside knight flexibly without blocking your long-diagonal bishop.',
                                                          },
                                                          children: [
                                                            {
                                                              id: 'cs-8-oo-w-smy',
                                                              uci: 'e1g1',
                                                              san: 'O-O',
                                                              style: 'solid',
                                                              explanation: {
                                                                ar: 'يبيّت الأبيض ليؤمّن ملكه ويدعم خطته على جناح الملك.',
                                                                en: 'White castles short to secure the king and prepare kingside expansion.',
                                                              },
                                                              children: [
                                                                {
                                                                  id: 'cs-8-oo-b-smy',
                                                                  uci: 'e8g8',
                                                                  san: 'O-O',
                                                                  style: 'solid',
                                                                  explanation: {
                                                                    ar: 'يبيّت الأسود بأمان ويصبح جاهزاً لفتح الهجوم المضاد في جناح الوزير.',
                                                                    en: 'Black castles safely and gets ready to launch queenside counterplay.',
                                                                  },
                                                                  quizHint: {
                                                                    ar: 'أمّن ملكك بالتبييت القصير قبل بدء خطة جناح الوزير.',
                                                                    en: 'Secure your king by castling short before launching queenside play.',
                                                                  },
                                                                  children: [
                                                                    {
                                                                      id: 'cs-9-be3-smy',
                                                                      uci: 'c1e3',
                                                                      san: 'Be3',
                                                                      style: 'balanced',
                                                                      explanation: {
                                                                        ar: 'يطوّر الأبيض الفيل ويراقب مربعي d4 و c5.',
                                                                        en: 'White develops the dark-squared bishop, watching d4 and c5.',
                                                                      },
                                                                      children: [
                                                                        {
                                                                          id: 'cs-9-rb8-smy',
                                                                          uci: 'a8b8',
                                                                          san: 'Rb8',
                                                                          style: 'positional',
                                                                          explanation: {
                                                                            ar: 'نقلة الأساتذة الكبار! تجهّز دفعة b5-b4 لفتح جناح الوزير وخلق هجوم مضاد سريع.',
                                                                            en: 'Classic GM move! Prepares b5-b4 to storm the queenside and generate rapid counterplay.',
                                                                          },
                                                                          quizHint: {
                                                                            ar: 'حرّك رخ جناح الوزير للتمهيد لهجوم البيدق المضاد على جناح الوزير.',
                                                                            en: 'Step your queenside rook over to prepare a flank pawn push.',
                                                                          },
                                                                          lineMeta: {
                                                                            lineId: 'closed-sicilian-g3-smyslov',
                                                                            title: {
                                                                              ar: 'تفريعة الفيانشيتو 3. g3 — نظام سميسلوف المتوازن (6... e6)',
                                                                              en: '3. g3 Fianchetto — Smyslov Queenside System (6... e6)',
                                                                            },
                                                                            whiteSystemLabel: {
                                                                              ar: '3. g3 الفيانشيتو',
                                                                              en: '3. g3 Fianchetto',
                                                                            },
                                                                            blackStyle: 'balanced',
                                                                            summary: {
                                                                              ar: 'إبقاء وتر Bg7 مفتوحاً بـ 6... e6 وتجهيز هجوم جناح الوزير السريع بـ 9... Rb8.',
                                                                              en: 'Keep the Bg7 diagonal open via 6... e6 and prepare queenside counterplay with 9... Rb8.',
                                                                            },
                                                                          },
                                                                        },
                                                                      ],
                                                                    },
                                                                  ],
                                                                },
                                                              ],
                                                            },
                                                          ],
                                                        },
                                                      ],
                                                    },
                                                  ],
                                                },
                                              ],
                                            },
                                          ],
                                        },
                                      ],
                                    },
                                  ],
                                },
                              ],
                            },
                          ],
                        },
                      ],
                    },

                    // =======================================================
                    // BRANCH 2: 3. f4 (Grand Prix Attack)
                    // =======================================================
                    {
                      id: 'cs-3-f4',
                      uci: 'f2f4',
                      san: 'f4',
                      style: 'aggressive',
                      explanation: {
                        ar: 'هجوم الجائزة الكبرى (Grand Prix): يسعى الأبيض لهجوم مباشر وسريع على ملك الأسود.',
                        en: 'The Grand Prix Attack: White aims for a fast, direct kingside attack.',
                      },
                      children: [
                        // BLACK BRANCHING POINT #2 (after 3. f4): 3... g6 vs 3... e6
                        {
                          id: 'cs-3-f4-g6',
                          uci: 'g7g6',
                          san: 'g6',
                          style: 'positional',
                          explanation: {
                            ar: 'يبني الأسود فيانشيتو صلب يقطع الوتر الطويل ويجهّز لاحتلال مربع d4.',
                            en: 'Black prepares a rock-solid fianchetto to dominate the long diagonal and fight for d4.',
                          },
                          branchChoiceSummary: {
                            ar: 'استراتيجية متوازنة: تسيطر على الوتر الطويل بـ Bg7 وتقفز بالحصان إلى d4 لإبطال هجوم الفيل Bb5.',
                            en: 'Positional & Balanced: Controls the long diagonal with Bg7 and leaps to d4 to neutralize Bb5.',
                          },
                          quizHint: {
                            ar: 'مهّد لفيانشيتو الفيل للسيطرة على الوتر الطويل أمام هجوم الخصم.',
                            en: 'Prepare a kingside fianchetto to take control of the long diagonal.',
                          },
                          children: [
                            {
                              id: 'cs-4-nf3-f4g6',
                              uci: 'g1f3',
                              san: 'Nf3',
                              style: 'balanced',
                              explanation: {
                                ar: 'يطوّر الأبيض الحصان ويدعم الوسط ومربع d4.',
                                en: 'White develops the knight, supporting the center and e5.',
                              },
                              children: [
                                {
                                  id: 'cs-4-bg7-f4g6',
                                  uci: 'f8g7',
                                  san: 'Bg7',
                                  style: 'positional',
                                  explanation: {
                                    ar: 'ينشر الفيل على الوتر الطويل ليزيد الضغط على مركز الأبيض.',
                                    en: 'Develops the bishop onto the long diagonal, pressuring White’s center.',
                                  },
                                  quizHint: {
                                    ar: 'طوّر الفيل إلى الوتر الطويل للضغط على الوسط ومنع راحة الأبيض.',
                                    en: 'Develop your dark-squared bishop onto the long diagonal.',
                                  },
                                  children: [
                                    {
                                      id: 'cs-5-bb5-f4g6',
                                      uci: 'f1b5',
                                      san: 'Bb5',
                                      style: 'aggressive',
                                      explanation: {
                                        ar: 'التفريعة الأخطر في Grand Prix: يهدد الأبيض بتشويه بيادق الأسود بـ Bxc6.',
                                        en: 'The sharpest Grand Prix move: White threatens to double Black’s pawns with Bxc6.',
                                      },
                                      children: [
                                        {
                                          id: 'cs-5-nd4-f4g6',
                                          uci: 'c6d4',
                                          san: 'Nd4',
                                          style: 'tactical',
                                          explanation: {
                                            ar: 'الترياق الشهير! يهرب الحصان من التكسير ويحتل مربع d4 مهاجماً الفيل والحصان.',
                                            en: 'The famous GM antidote! Leaps out of the pin into d4, attacking both the bishop and knight.',
                                          },
                                          quizHint: {
                                            ar: 'اهرب بالحصان من الربط واقفز به لاحتلال مربع مركزي مزعج للخصم.',
                                            en: 'Jump your knight out of the pin into an active central outpost.',
                                          },
                                          children: [
                                            {
                                              id: 'cs-6-oo-f4g6',
                                              uci: 'e1g1',
                                              san: 'O-O',
                                              style: 'solid',
                                              explanation: {
                                                ar: 'يبيّت الأبيض ليحمي ملكه ويبقي الخيارات مفتوحة.',
                                                en: 'White castles kingside to complete development safely.',
                                              },
                                              children: [
                                                {
                                                  id: 'cs-6-a6-f4g6',
                                                  uci: 'a7a6',
                                                  san: 'a6',
                                                  style: 'aggressive',
                                                  explanation: {
                                                    ar: 'يطارد الفيل الأبيض فوراً بوقت مجاني تمهيداً لتوسع جناح الوزير.',
                                                    en: 'Questions the bishop immediately with tempo while preparing queenside space.',
                                                  },
                                                  quizHint: {
                                                    ar: 'اطرد الفيل الأبيض بيدق الجناح لتكسب وقتاً مهماً في جناح الوزير.',
                                                    en: 'Question the active bishop with a queenside wing pawn to gain tempo.',
                                                  },
                                                  children: [
                                                    {
                                                      id: 'cs-7-bc4-f4g6',
                                                      uci: 'b5c4',
                                                      san: 'Bc4',
                                                      style: 'balanced',
                                                      explanation: {
                                                        ar: 'ينسحب الفيل إلى وتر a2-g8 مستهدفاً نقطة f7.',
                                                        en: 'The bishop retreats to the a2-g8 diagonal aiming at f7.',
                                                      },
                                                      children: [
                                                        {
                                                          id: 'cs-7-e6-f4g6',
                                                          uci: 'e7e6',
                                                          san: 'e6',
                                                          style: 'solid',
                                                          explanation: {
                                                            ar: 'يغلق وتر الفيل c4 تماماً ويفتح الطريق لتطوير حصان g8.',
                                                            en: 'Completely blunts the c4 bishop and prepares smooth knight development.',
                                                          },
                                                          quizHint: {
                                                            ar: 'أغلق وتر الفيل الأبيض المتجه نحو نقطة ضعفك ومهّد لتطوير الحصان الثاني.',
                                                            en: 'Blunt the opponent’s bishop diagonal and prepare smooth knight development.',
                                                          },
                                                          children: [
                                                            {
                                                              id: 'cs-8-d3-f4g6',
                                                              uci: 'd2d3',
                                                              san: 'd3',
                                                              style: 'solid',
                                                              explanation: {
                                                                ar: 'يفتح الأبيض لفيله الآخر ويثبّت هيكل البيادق.',
                                                                en: 'White opens the diagonal for the c1 bishop and reinforces the center.',
                                                              },
                                                              children: [
                                                                {
                                                                  id: 'cs-8-nge7-f4g6',
                                                                  uci: 'g8e7',
                                                                  san: 'Ne7',
                                                                  style: 'balanced',
                                                                  explanation: {
                                                                    ar: 'انتشار متكامل ومريح! الأسود جاهز للتبييت والضرب بـ d5 أو b5.',
                                                                    en: 'Harmonious development! Black is ready to castle and strike with d5 or b5.',
                                                                  },
                                                                  quizHint: {
                                                                    ar: 'أكمل تطوير حصان جناح الملك بمرونة استعداداً للتبييت القصير.',
                                                                    en: 'Develop your remaining knight flexibly in preparation for castling.',
                                                                  },
                                                                  lineMeta: {
                                                                    lineId: 'closed-sicilian-f4-g6',
                                                                    title: {
                                                                      ar: 'هجوم الجائزة الكبرى 3. f4 — نظام الفيانشيتو والمربع المركزي (3... g6)',
                                                                      en: '3. f4 Grand Prix — Fianchetto & d4 Outpost (3... g6)',
                                                                    },
                                                                    whiteSystemLabel: {
                                                                      ar: '3. f4 الجائزة الكبرى',
                                                                      en: '3. f4 Grand Prix',
                                                                    },
                                                                    blackStyle: 'positional',
                                                                    summary: {
                                                                      ar: 'إبطال خطورة 5. Bb5 بالقفزة القوية 5... Nd4 مع فيل g7 نشط وانتشار متماسك.',
                                                                      en: 'Neutralize 5. Bb5 with the crisp 5... Nd4 leap, active Bg7, and harmonious setup.',
                                                                    },
                                                                  },
                                                                },
                                                              ],
                                                            },
                                                          ],
                                                        },
                                                      ],
                                                    },
                                                  ],
                                                },
                                              ],
                                            },
                                          ],
                                        },
                                      ],
                                    },
                                  ],
                                },
                              ],
                            },
                          ],
                        },
                        {
                          id: 'cs-3-f4-e6',
                          uci: 'e7e6',
                          san: 'e6',
                          style: 'aggressive',
                          explanation: {
                            ar: 'يحضر الأسود لضربة مركزية فورية بـ d5 لتفكيك هجوم الجائزة الكبرى من جذوره.',
                            en: 'Black prepares an immediate d5 central counter-strike to dismantle the Grand Prix Attack.',
                          },
                          branchChoiceSummary: {
                            ar: 'هجومية مضادة في الوسط: تجهّز الضربة الفورية d5! لتفجير الوسط قبل أن يبدأ الأبيض هجومه.',
                            en: 'Aggressive Central Counter: Prepares an immediate d5! break to shatter the center before White attacks.',
                          },
                          quizHint: {
                            ar: 'مهّد بخطوة بيدقية مركزية للرد السريع بضربة وسطية مضادة.',
                            en: 'Support an immediate central pawn counter-strike with a flexible pawn step.',
                          },
                          children: [
                            {
                              id: 'cs-4-nf3-f4e6',
                              uci: 'g1f3',
                              san: 'Nf3',
                              style: 'balanced',
                              explanation: {
                                ar: 'يطوّر الأبيض الحصان ويدعم الوسط قبل التبييت.',
                                en: 'White develops the kingside knight to support the center.',
                              },
                              children: [
                                {
                                  id: 'cs-4-d5-f4e6',
                                  uci: 'd7d5',
                                  san: 'd5',
                                  style: 'aggressive',
                                  explanation: {
                                    ar: 'ضربة وسطية قوية! تتحدى بيدق e4 مباشرة وتستغل تقدم الأبيض المبكر بـ f4.',
                                    en: 'Direct central punch! Challenges e4 immediately while f4 has loosened White’s kingside.',
                                  },
                                  quizHint: {
                                    ar: 'اضرب وسط الأبيض فوراً ببيدق الوسط قبل أن يكتمل هجومه.',
                                    en: 'Strike immediately in the center with a pawn break before White can attack.',
                                  },
                                  children: [
                                    {
                                      id: 'cs-5-bb5-f4e6',
                                      uci: 'f1b5',
                                      san: 'Bb5',
                                      style: 'aggressive',
                                      explanation: {
                                        ar: 'يربط الأبيض الحصان c6 بالملك لزيادة الضغط على وسط الأسود.',
                                        en: 'White pins the c6 knight to keep pressure on Black’s center.',
                                      },
                                      children: [
                                        {
                                          id: 'cs-5-nge7-f4e6',
                                          uci: 'g8e7',
                                          san: 'Ne7',
                                          style: 'solid',
                                          explanation: {
                                            ar: 'يدعم الحصان المربوط حتى يستطيع الأسود الاستعادة بالحصان دون تشويه البيادق.',
                                            en: 'Defends the pinned knight so Black can recapture cleanly without doubled pawns.',
                                          },
                                          quizHint: {
                                            ar: 'ادعم حصانك المربوط بتطوير الحصان الثاني حتى لا تتشوه بيادقك.',
                                            en: 'Back up your pinned knight with the other knight to avoid doubled pawns.',
                                          },
                                          children: [
                                            {
                                              id: 'cs-6-exd5-f4e6',
                                              uci: 'e4d5',
                                              san: 'exd5',
                                              style: 'balanced',
                                              explanation: {
                                                ar: 'يفك الأبيض التوتر المركزي لتجنب إغلاق الوسط بـ d4.',
                                                en: 'White resolves the central tension to avoid getting cramped by d4.',
                                              },
                                              children: [
                                                {
                                                  id: 'cs-6-exd5-b-f4e6',
                                                  uci: 'e6d5',
                                                  san: 'exd5',
                                                  style: 'balanced',
                                                  explanation: {
                                                    ar: 'استعادة طبيعية تفتح وتر فيل c8 وتمنح الأسود مساحة مركزية ممتازة.',
                                                    en: 'Natural recapture opening the c8 bishop’s diagonal and claiming central space.',
                                                  },
                                                  quizHint: {
                                                    ar: 'استعد البيدق بالبيدق لتفتح الطريق أمام فيل جناح الوزير وتكسب مساحة.',
                                                    en: 'Recapture with a pawn to open the diagonal for your light-squared bishop.',
                                                  },
                                                  children: [
                                                    {
                                                      id: 'cs-7-oo-f4e6',
                                                      uci: 'e1g1',
                                                      san: 'O-O',
                                                      style: 'solid',
                                                      explanation: {
                                                        ar: 'يؤمّن الأبيض ملكه ويضع رخه على عمود e المفتوح لاحقاً.',
                                                        en: 'White castles safely and readies the rook for the open e-file.',
                                                      },
                                                      children: [
                                                        {
                                                          id: 'cs-7-a6-f4e6',
                                                          uci: 'a7a6',
                                                          san: 'a6',
                                                          style: 'aggressive',
                                                          explanation: {
                                                            ar: 'يجبر الفيل الأبيض على التراجع أو التكسير ومنح الأسود زوج الفيلة.',
                                                            en: 'Forces the bishop to decide immediately, often conceding the bishop pair.',
                                                          },
                                                          quizHint: {
                                                            ar: 'اضغط على الفيل الرابط ببيدق الجناح لإجباره على اتخاذ قرار فوري.',
                                                            en: 'Put the question to the pinning bishop with your edge pawn.',
                                                          },
                                                          children: [
                                                            {
                                                              id: 'cs-8-bxc6-f4e6',
                                                              uci: 'b5c6',
                                                              san: 'Bxc6+',
                                                              style: 'balanced',
                                                              explanation: {
                                                                ar: 'يكسر الأبيض الفيل بالحصان مع كش قبل أن يهدد الأسود بكسب مساحة إضافية.',
                                                                en: 'White trades the bishop for the knight with check.',
                                                              },
                                                              children: [
                                                                {
                                                                  id: 'cs-8-nxc6-f4e6',
                                                                  uci: 'e7c6',
                                                                  san: 'Nxc6',
                                                                  style: 'solid',
                                                                  explanation: {
                                                                    ar: 'موقف ممتاز للأسود! بيادق سليمة وزوج فيلة نشط وتبييت سهل في النقلة التالية.',
                                                                    en: 'Ideal position for Black! Healthy pawns, the bishop pair, and smooth castling next.',
                                                                  },
                                                                  quizHint: {
                                                                    ar: 'استعد القطعة بالحصان لتحافظ على هيكل بيادق سليم بالكامل.',
                                                                    en: 'Recapture cleanly with your knight to keep your pawn structure spotless.',
                                                                  },
                                                                  lineMeta: {
                                                                    lineId: 'closed-sicilian-f4-e6-d5',
                                                                    title: {
                                                                      ar: 'هجوم الجائزة الكبرى 3. f4 — الضربة المركزية المباشرة (3... e6 و 4... d5)',
                                                                      en: '3. f4 Grand Prix — Direct Central Break (3... e6 & 4... d5)',
                                                                    },
                                                                    whiteSystemLabel: {
                                                                      ar: '3. f4 الجائزة الكبرى',
                                                                      en: '3. f4 Grand Prix',
                                                                    },
                                                                    blackStyle: 'aggressive',
                                                                    summary: {
                                                                      ar: 'تفجير الوسط مبكراً بـ 3... e6 و 4... d5 مع الحفاظ على هيكل بيادق نقي وزوج الفيلة.',
                                                                      en: 'Counter-strike immediately with 3... e6 and 4... d5 while keeping clean pawns and the bishop pair.',
                                                                    },
                                                                  },
                                                                },
                                                              ],
                                                            },
                                                          ],
                                                        },
                                                      ],
                                                    },
                                                  ],
                                                },
                                              ],
                                            },
                                          ],
                                        },
                                      ],
                                    },
                                  ],
                                },
                              ],
                            },
                          ],
                        },
                      ],
                    },

                    // =======================================================
                    // BRANCH 3: 3. Nf3 (Flexible Knights / Closed Setup)
                    // =======================================================
                    {
                      id: 'cs-3-nf3',
                      uci: 'g1f3',
                      san: 'Nf3',
                      style: 'flexible',
                      explanation: {
                        ar: 'نقلة مرنة للأبيض تبقي خيارات Bb5 أو Bc4 أو التحول لـ d3 مفتوحة.',
                        en: 'A flexible move keeping Bb5, Bc4, or quiet d3 setups open for White.',
                      },
                      children: [
                        // BLACK BRANCHING POINT #3 (after 3. Nf3): 3... e6 vs 3... g6
                        {
                          id: 'cs-3-nf3-e6',
                          uci: 'e7e6',
                          san: 'e6',
                          style: 'solid',
                          explanation: {
                            ar: 'نظام كلاسيكي صلب يحمي مربع d5 ويغلق وتر f7 ويمهّد لتطوير هادئ ومريح.',
                            en: 'A rock-solid classical setup guarding d5, blunting f7 attacks, and preparing smooth development.',
                          },
                          branchChoiceSummary: {
                            ar: 'دفاعية صلبة: تغلق وتر f7 وتحصّن الوسط تمهيداً لـ Nge7 والضربة المركزية d5 بنشاط مريح.',
                            en: 'Solid & Defensive: Blunts the f7 diagonal and prepares Nge7 followed by a clean central d5 equalizer.',
                          },
                          quizHint: {
                            ar: 'حصّن موقفك بخطوة بيدقية صلبة تغلق الوتر وتفتح للفيل الأسود.',
                            en: 'Fortify your setup with a solid central pawn move that opens a line for your bishop.',
                          },
                          children: [
                            {
                              id: 'cs-4-bb5-nf3e6',
                              uci: 'f1b5',
                              san: 'Bb5',
                              style: 'positional',
                              explanation: {
                                ar: 'يضغط الأبيض على الحصان c6 بأسلوب روسوليمو لمنع تمدد الأسود بسهولة.',
                                en: 'White pressures the c6 knight in Rossolimo style to contest central squares.',
                              },
                              children: [
                                {
                                  id: 'cs-4-nge7-nf3e6',
                                  uci: 'g8e7',
                                  san: 'Nge7',
                                  style: 'solid',
                                  explanation: {
                                    ar: 'يحمي الحصان c6 لمنع البيادق المضاعفة ويهيّئ لطرد الفيل بـ a6.',
                                    en: 'Defends c6 to avoid doubled pawns and prepares to kick the bishop with a6.',
                                  },
                                  quizHint: {
                                    ar: 'طوّر الحصان الثاني لحماية الحصان المربوط وتجنب البيادق المضاعفة.',
                                    en: 'Develop the other knight to defend the pinned knight and avoid doubled pawns.',
                                  },
                                  children: [
                                    {
                                      id: 'cs-5-oo-nf3e6',
                                      uci: 'e1g1',
                                      san: 'O-O',
                                      style: 'solid',
                                      explanation: {
                                        ar: 'يبيّت الأبيض مبكراً ليؤمّن ملكه قبل الصراع في الوسط.',
                                        en: 'White castles early to safeguard the king before central clashes.',
                                      },
                                      children: [
                                        {
                                          id: 'cs-5-a6-nf3e6',
                                          uci: 'a7a6',
                                          san: 'a6',
                                          style: 'balanced',
                                          explanation: {
                                            ar: 'يسأل الفيل عن نيته ويكسب مساحة مهمة على جناح الوزير.',
                                            en: 'Questions the bishop immediately and gains valuable queenside space.',
                                          },
                                          quizHint: {
                                            ar: 'اطلب الفيل المتقدم ببيدق الجناح لكسب مساحة ووقت.',
                                            en: 'Kick the advanced bishop with your wing pawn to gain space and tempo.',
                                          },
                                          children: [
                                            {
                                              id: 'cs-6-be2-nf3e6',
                                              uci: 'b5e2',
                                              san: 'Be2',
                                              style: 'solid',
                                              explanation: {
                                                ar: 'يتراجع الفيل حفاظاً على زوج الفيلة ولكن ذلك يمنح الأسود حرية في الوسط.',
                                                en: 'The bishop retreats to keep the bishop pair, giving Black a free hand in the center.',
                                              },
                                              children: [
                                                {
                                                  id: 'cs-6-d5-nf3e6',
                                                  uci: 'd7d5',
                                                  san: 'd5',
                                                  style: 'aggressive',
                                                  explanation: {
                                                    ar: 'ضربة وسطية مثالية التوقيت تعادل الموقف فوراً وتنشّط قطع الأسود.',
                                                    en: 'Perfectly timed central break that immediately equalizes and activates Black’s pieces.',
                                                  },
                                                  quizHint: {
                                                    ar: 'استغل تراجع الفيل واضرب في الوسط فوراً ببيدق المركز.',
                                                    en: 'Seize the moment after the bishop retreats and break in the center.',
                                                  },
                                                  children: [
                                                    {
                                                      id: 'cs-7-exd5-nf3e6',
                                                      uci: 'e4d5',
                                                      san: 'exd5',
                                                      style: 'balanced',
                                                      explanation: {
                                                        ar: 'يكسر الأبيض في الوسط لفتح عمود e أمام رخه.',
                                                        en: 'White exchanges in the center to open the e-file.',
                                                      },
                                                      children: [
                                                        {
                                                          id: 'cs-7-nxd5-nf3e6',
                                                          uci: 'e7d5',
                                                          san: 'Nxd5',
                                                          style: 'positional',
                                                          explanation: {
                                                            ar: 'يتمركز الحصان بنشاط في قلب الرقعة ويفتح الطريق لفيل f8.',
                                                            en: 'Centralizes the knight actively and clears the path for the f8 bishop.',
                                                          },
                                                          quizHint: {
                                                            ar: 'استعد البيدق بالحصان لتتمركز بقطعة نشطة في قلب الرقعة.',
                                                            en: 'Recapture actively with your knight to centralize it.',
                                                          },
                                                          children: [
                                                            {
                                                              id: 'cs-8-d4-nf3e6',
                                                              uci: 'd2d4',
                                                              san: 'd4',
                                                              style: 'balanced',
                                                              explanation: {
                                                                ar: 'يفتح الأبيض الوسط لتنشيط فيله c1 ومحاربة الحصان المركزي.',
                                                                en: 'White opens the center to activate the c1 bishop and challenge the central knight.',
                                                              },
                                                              children: [
                                                                {
                                                                  id: 'cs-8-be7-nf3e6',
                                                                  uci: 'f8e7',
                                                                  san: 'Be7',
                                                                  style: 'solid',
                                                                  explanation: {
                                                                    ar: 'انتشار سلس ومتماسك يجهّز للتبييت القصير بتعادل مريح تماماً للأسود.',
                                                                    en: 'Calm, solid development readying kingside castling with full equality for Black.',
                                                                  },
                                                                  quizHint: {
                                                                    ar: 'طوّر فيل جناح الملك بهدوء للتحضير للتبييت القصير.',
                                                                    en: 'Develop your kingside bishop calmly to get ready for castling.',
                                                                  },
                                                                  lineMeta: {
                                                                    lineId: 'closed-sicilian-nf3-e6',
                                                                    title: {
                                                                      ar: 'تفريعة الحصان 3. Nf3 — النظام الكلاسيكي الصلب (3... e6)',
                                                                      en: '3. Nf3 Setup — Solid Classical System (3... e6)',
                                                                    },
                                                                    whiteSystemLabel: {
                                                                      ar: '3. Nf3 الحصان المرن',
                                                                      en: '3. Nf3 Flexible',
                                                                    },
                                                                    blackStyle: 'solid',
                                                                    summary: {
                                                                      ar: 'دفاع صلب بـ 3... e6 و 4... Nge7 يتبعه تحرير كامل للوسط بـ 6... d5 وتمركز نشط.',
                                                                      en: 'Solid 3... e6 and 4... Nge7 defense followed by a freeing 6... d5 central strike.',
                                                                    },
                                                                  },
                                                                },
                                                              ],
                                                            },
                                                          ],
                                                        },
                                                      ],
                                                    },
                                                  ],
                                                },
                                              ],
                                            },
                                          ],
                                        },
                                      ],
                                    },
                                  ],
                                },
                              ],
                            },
                          ],
                        },
                        {
                          id: 'cs-3-nf3-g6',
                          uci: 'g7g6',
                          san: 'g6',
                          style: 'flexible',
                          explanation: {
                            ar: 'خيار ديناميكي يجهّز لتطوير الفيل إلى g7 والسيطرة المبكرة على المربعات السوداء.',
                            en: 'A dynamic choice preparing Bg7 for early control of the dark squares and center.',
                          },
                          branchChoiceSummary: {
                            ar: 'مرنة ونشطة: تطوّر الفيل إلى g7 للضغط المبكر على الوسط ومواجهة الفيل الهجومي Bc4 بمرونة.',
                            en: 'Flexible & Active: Fianchettoes on g7 for early dark-square pressure against White’s Bc4 setup.',
                          },
                          quizHint: {
                            ar: 'مهّد لتطوير الفيل عبر الفيانشيتو للسيطرة المبكرة على المربعات السوداء.',
                            en: 'Prepare a kingside fianchetto for early dark-square control.',
                          },
                          children: [
                            {
                              id: 'cs-4-bc4-nf3g6',
                              uci: 'f1c4',
                              san: 'Bc4',
                              style: 'aggressive',
                              explanation: {
                                ar: 'يوجّه الأبيض فيله مباشرة نحو نقطة f7 ويمهّد للتبييت القصير.',
                                en: 'White aims the bishop actively toward f7 and prepares quick castling.',
                              },
                              children: [
                                {
                                  id: 'cs-4-bg7-nf3g6',
                                  uci: 'f8g7',
                                  san: 'Bg7',
                                  style: 'positional',
                                  explanation: {
                                    ar: 'ينشر الفيل على الوتر الطويل ويحرس جناح الملك ومربع d4 بقوة.',
                                    en: 'Develops the bishop onto the long diagonal, guarding the kingside and eyeing d4.',
                                  },
                                  quizHint: {
                                    ar: 'ضع الفيل على الوتر الطويل لتنشيطه ومواجهة ضغط الأبيض.',
                                    en: 'Develop your bishop onto the long diagonal.',
                                  },
                                  children: [
                                    {
                                      id: 'cs-5-d3-nf3g6',
                                      uci: 'd2d3',
                                      san: 'd3',
                                      style: 'solid',
                                      explanation: {
                                        ar: 'يحمي الأبيض بيدق e4 ويفتح الوتر لفيله الآخر مع إبقاء الوسط مغلقاً.',
                                        en: 'White supports e4 and opens the c1-h6 diagonal while keeping the position closed.',
                                      },
                                      children: [
                                        {
                                          id: 'cs-5-d6-nf3g6',
                                          uci: 'd7d6',
                                          san: 'd6',
                                          style: 'solid',
                                          explanation: {
                                            ar: 'يؤمّن الأسود مربع e5 ويفتح الطريق لتطوير فيل جناح الوزير.',
                                            en: 'Black secures e5 and opens lines for the queenside bishop.',
                                          },
                                          quizHint: {
                                            ar: 'ثبّت وسطك بيدقياً وافتح المجال لتطوير فيل جناح الوزير.',
                                            en: 'Support your center with a pawn move and open a diagonal for your queenside bishop.',
                                          },
                                          children: [
                                            {
                                              id: 'cs-6-oo-nf3g6',
                                              uci: 'e1g1',
                                              san: 'O-O',
                                              style: 'solid',
                                              explanation: {
                                                ar: 'يؤمّن الأبيض ملكه ويكمل المرحلة الأولى من الانتشار.',
                                                en: 'White castles safely and completes initial development.',
                                              },
                                              children: [
                                                {
                                                  id: 'cs-6-nf6-nf3g6',
                                                  uci: 'g8f6',
                                                  san: 'Nf6',
                                                  style: 'balanced',
                                                  explanation: {
                                                    ar: 'يطوّر الحصان بنشاط نحو الوسط (بما أن الأبيض لم يلعب f4) ويمهّد للتبييت.',
                                                    en: 'Develops actively toward the center (since White skipped f4) and prepares castling.',
                                                  },
                                                  quizHint: {
                                                    ar: 'طوّر حصان جناح الملك بنشاط نحو الوسط استعداداً للتبييت.',
                                                    en: 'Develop your kingside knight actively toward the center to prepare castling.',
                                                  },
                                                  children: [
                                                    {
                                                      id: 'cs-7-a4-nf3g6',
                                                      uci: 'a2a4',
                                                      san: 'a4',
                                                      style: 'positional',
                                                      explanation: {
                                                        ar: 'يكبح الأبيض توسّع الأسود في جناح الوزير عبر b5 ويوفر مخرجاً للفيل c4.',
                                                        en: 'White restrains b5 on the queenside and gives the c4 bishop a safe retreat on a2.',
                                                      },
                                                      children: [
                                                        {
                                                          id: 'cs-7-oo-nf3g6',
                                                          uci: 'e8g8',
                                                          san: 'O-O',
                                                          style: 'solid',
                                                          explanation: {
                                                            ar: 'يبيّت الأسود بأمان ليدخل منتصف المباراة بملك محصّن وقطع منسجمة.',
                                                            en: 'Black castles safely into a well-protected shelter with harmonious pieces.',
                                                          },
                                                          quizHint: {
                                                            ar: 'أمّن ملكك بالتبييت القصير قبل بدء أي عمليات في الوسط.',
                                                            en: 'Castle kingside to safeguard your king.',
                                                          },
                                                          children: [
                                                            {
                                                              id: 'cs-8-h3-nf3g6',
                                                              uci: 'h2h3',
                                                              san: 'h3',
                                                              style: 'solid',
                                                              explanation: {
                                                                ar: 'يمنع الأبيض ربط الحصان عبر Bg4 ويحافظ على استقرار جناح الملك.',
                                                                en: 'White prevents Bg4 pins and keeps the kingside tidy.',
                                                              },
                                                              children: [
                                                                {
                                                                  id: 'cs-8-e6-nf3g6',
                                                                  uci: 'e7e6',
                                                                  san: 'e6',
                                                                  style: 'flexible',
                                                                  explanation: {
                                                                    ar: 'يبطل مفعول الفيل c4 ويهيّئ لدفعة الوسط d5! بوقت مجاني ضد الفيل.',
                                                                    en: 'Blunts the c4 bishop and prepares a strong d5! central break with tempo.',
                                                                  },
                                                                  quizHint: {
                                                                    ar: 'أبطل مفعول الفيل الأبيض بخطوة بيدقية هادئة تمهّد لدفعة وسطية لاحقاً.',
                                                                    en: 'Blunt the opponent’s bishop with a solid pawn step preparing a future central break.',
                                                                  },
                                                                  lineMeta: {
                                                                    lineId: 'closed-sicilian-nf3-g6',
                                                                    title: {
                                                                      ar: 'تفريعة الحصان 3. Nf3 — نظام الفيانشيتو النشط ضد Bc4 (3... g6)',
                                                                      en: '3. Nf3 Setup — Active Fianchetto vs Bc4 (3... g6)',
                                                                    },
                                                                    whiteSystemLabel: {
                                                                      ar: '3. Nf3 الحصان المرن',
                                                                      en: '3. Nf3 Flexible',
                                                                    },
                                                                    blackStyle: 'flexible',
                                                                    summary: {
                                                                      ar: 'انتشار مرن بـ g6 و Bg7 و Nf6 ضد 4. Bc4 مع التحضير للضربة المركزية 8... e6 ثم d5.',
                                                                      en: 'Flexible g6/Bg7/Nf6 setup against 4. Bc4, preparing 8... e6 followed by a thematic d5 break.',
                                                                    },
                                                                  },
                                                                },
                                                              ],
                                                            },
                                                          ],
                                                        },
                                                      ],
                                                    },
                                                  ],
                                                },
                                              ],
                                            },
                                          ],
                                        },
                                      ],
                                    },
                                  ],
                                },
                              ],
                            },
                          ],
                        },
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
  ],
};
