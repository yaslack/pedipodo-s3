"""Annales 2025-2026 (session 1) d'UEC 9, 10, 13 et 24, récupérées des quiz Moodle
« LSS : Informations pédagogiques > Annales 2025-2026 - Semestre 3 » (corrigé officiel affiché
après « Tout envoyer et terminer », le 7 déc. 2026).

Chaque quiz est une suite de Vrai/Faux, 5 par thème : on les regroupe en un QCM à 5 propositions,
comme les autres annales de l'app. Relancer le script remplace les questions « -m26- ».

    python3 tools/annales-moodle-2026.py
"""
import json
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
UE_DIR = ROOT / "src/data/ue"
FICHE_DIR = ROOT / "src/data/fiches"
YEAR = "2025-2026"

# (sheetId, question, [(proposition, vrai?)] * 5, explication, difficulté)
DATA = {
    "uec-9": [
        ("uec9-s1", "Concernant le pédiatre et les 1000 premiers jours :", [
            ("La notion des 1000 premiers jours correspond aux trois premières années de vie après la naissance", False),
            ("Les pédiatres sont les médecins des enfants jusqu'à 15 ans", False),
            ("Le concept des 1000 premiers jours établit un lien entre des problèmes médicaux à cet âge et des pathologies apparaissant à l'âge adulte", True),
            ("Les deux lieux principaux d'exercice du pédiatre sont l'intra-hospitalier et le libéral", True),
            ("En France, les enfants doivent être obligatoirement suivis par un pédiatre", False),
        ], "Les 1000 jours vont du début de la grossesse aux 2 ans de l'enfant, pas des 3 ans qui suivent la naissance (A faux), et cette période conditionne la santé d'adulte (C vrai). Le pédiatre suit l'enfant jusqu'à 18 ans (B faux), à l'hôpital ou en libéral (D vrai), mais un généraliste ou la PMI peuvent aussi le suivre : rien n'oblige à voir un pédiatre (E faux).", "easy"),
        ("uec9-s1", "À propos des services de PMI :", [
            ("Ils reçoivent les enfants sans rendez-vous", True),
            ("Ils jouent un rôle important dans le dépistage de l'enfance en danger", True),
            ("Ils sont localisés en intra-hospitalier", False),
            ("Ils interviennent à l'école primaire en classe de CM1-CM2", False),
            ("Ils ont été créés après l'épidémie de COVID", False),
        ], "La PMI dépend du département et reçoit dans des centres de quartier, gratuitement et souvent sans rendez-vous (A vrai), pas à l'hôpital (C faux). Elle repère l'enfance en danger (B vrai). À l'école, elle fait le bilan de 3-4 ans en maternelle, pas en CM1-CM2 (D faux). Elle existe depuis 1945 (E faux).", "easy"),
        ("uec9-s2", "À propos des domaines évalués par le score d'Apgar :", [
            ("La fréquence respiratoire", True),
            ("La réactivité", True),
            ("Le rythme cardiaque", True),
            ("La coloration cutanée", True),
            ("Le tonus", True),
        ], "Tout est vrai : le score d'Apgar note de 0 à 2 cinq critères, à 1, 5 et 10 minutes de vie : fréquence cardiaque, respiration, tonus, réactivité et coloration de la peau.", "easy"),
        ("uec9-s2", "Concernant les nouveau-nés :", [
            ("Chez les nouveau-nés normaux, on retrouve une attitude en hyperextension aux membres supérieurs et inférieurs", False),
            ("La prématurité est définie par une naissance en dessous de 37 semaines d'aménorrhée", True),
            ("La notion de petit poids pour l'âge gestationnel est la même chose que le retard de croissance intra-utérin", False),
            ("La mesure du périmètre crânien n'a d'intérêt qu'à partir de l'âge de 6 mois", False),
            ("Les réflexes archaïques doivent être retrouvés lors de l'examen d'un nouveau-né normal", True),
        ], "Le nouveau-né normal a les 4 membres en flexion, pas en hyperextension (A faux). Prématuré = né avant 37 SA (B vrai). Le PAG est un constat de poids à la naissance ; le RCIU est un ralentissement de la croissance pendant la grossesse : ce n'est pas la même chose (C faux). Le périmètre crânien se mesure dès la naissance (35 cm en moyenne) (D faux). Les réflexes archaïques sont présents chez le nouveau-né normal (E vrai).", "medium"),
        ("uec9-s3", "Concernant la croissance normale des enfants :", [
            ("À la naissance, la taille des enfants est en moyenne de 50 cm", True),
            ("La taille moyenne d'un enfant de 4 ans est de 100 cm", True),
            ("La croissance moyenne entre 4 ans et 12 ans est de 5 cm/an", True),
            ("À la puberté, on note une accélération de la vitesse de croissance", True),
            ("La taille définitive des enfants est indépendante de la taille parentale", False),
        ], "50 cm à la naissance, 100 cm à 4 ans, puis environ 5 cm par an jusqu'à la puberté, qui accélère la croissance (A à D vrais). La taille finale dépend de celle des parents : c'est la taille cible parentale (E faux).", "easy"),
        ("uec9-s4", "Concernant la puberté :", [
            ("Elle débute plus précocement chez les garçons", False),
            ("Le premier signe chez les filles est l'apparition d'une pilosité axillaire", False),
            ("Elle est précoce chez les filles lorsqu'elle débute avant 8 ans", True),
            ("Elle est retardée chez les garçons lorsqu'elle n'a pas débuté à 12 ans", False),
            ("Elle peut être influencée par la pratique sportive", True),
        ], "La puberté commence plus tôt chez les filles (A faux), par le développement des seins (B faux). Elle est précoce avant 8 ans chez la fille (C vrai) et retardée chez le garçon si rien n'a commencé à 14 ans, pas 12 (D faux). Le poids, le stress et le sport intensif peuvent l'influencer (E vrai).", "medium"),
        ("uec9-s5", "Concernant le développement moteur des enfants :", [
            ("La station assise doit être acquise avant 9 mois", True),
            ("La marche est acquise en moyenne entre 12 et 15 mois", True),
            ("L'acquisition de la marche est systématiquement précédée du déplacement à 4 pattes", False),
            ("Les enfants ne courent pas avant 3 ans", False),
            ("L'environnement familial influence les étapes du développement moteur", True),
        ], "Assis avant 9 mois (sinon c'est un signe d'alerte) et marche vers 12-15 mois (A et B vrais). Certains enfants ne passent jamais par le 4 pattes (C faux). Un enfant court bien avant 3 ans (D faux). Le développement dépend des gènes, de l'environnement et du temps (E vrai).", "medium"),
        ("uec9-s5", "Concernant le développement du langage des enfants :", [
            ("Le gazouillis précède le babillage", True),
            ("Les premiers mots sont émis en moyenne entre 12 et 15 mois", True),
            ("À 2 ans, les enfants doivent faire des phrases comprenant un sujet, un verbe et un complément", False),
            ("Le développement de la compréhension précède celui de l'expression", True),
            ("L'environnement familial influence les étapes du développement langagier", True),
        ], "Gazouillis (2-3 mois) puis babillage (6-10 mois), premiers mots vers 12-15 mois (A et B vrais). À 2 ans, l'enfant associe 2 mots ; les petites phrases viennent vers 2-3 ans (C faux). L'enfant comprend avant de savoir dire (D vrai), et l'environnement compte (E vrai).", "medium"),
        ("uec9-s6", "Concernant les recommandations pour le couchage des enfants :", [
            ("La température ambiante de la chambre doit être comprise entre 22 et 24 °C", False),
            ("Il est recommandé d'utiliser une couette pour éviter l'hypothermie nocturne", False),
            ("Le couchage sur le ventre est recommandé", False),
            ("L'utilisation de la tétine est interdite", False),
            ("Le partage de la chambre avec le nourrisson est encouragé jusqu'à 6 mois", True),
        ], "Pour prévenir la mort subite du nourrisson : chambre pas trop chauffée, autour de 18-20 °C (A faux), pas de couette ni d'oreiller mais une turbulette (B faux), couchage sur le dos (C faux). La tétine est protectrice, pas interdite (D faux). Le bébé dort dans la chambre des parents jusqu'à 6 mois, mais pas dans leur lit (E vrai).", "medium"),
        ("uec9-s6", "Concernant la fièvre chez l'enfant :", [
            ("Elle est définie par une température corporelle supérieure à 38 °C", True),
            ("Elle est le principal signe des infections", True),
            ("Elle est le plus souvent liée à une infection bactérienne que virale", False),
            ("Elle nécessite systématiquement un traitement", False),
            ("Elle expose au risque de crise épileptique hyperthermique", True),
        ], "Fièvre = plus de 38 °C, c'est le principal signe d'infection (A et B vrais). Elle est surtout virale (C faux). On ne traite pas systématiquement le chiffre : on traite l'inconfort de l'enfant (D faux). Elle peut donner une convulsion fébrile (E vrai).", "easy"),
    ],
    "uec-10": [
        ("vieillissement-egs", "À propos du vieillissement :", [
            ("Le vieillissement amène des modifications structurelles des organes", True),
            ("Il s'agit d'un processus lent et physiologique", True),
            ("Le vieillissement des organes peut être accéléré notamment en lien avec les maladies chroniques", True),
            ("Le vieillissement est uniquement la résultante des facteurs génétiques liés à la personne", False),
            ("Il existe un vieillissement pathologique qui se traduit notamment par une perte d'autonomie chez la personne âgée", True),
        ], "Le vieillissement est un processus lent et normal qui modifie la structure des organes, accéléré par les maladies chroniques, avec une forme pathologique qui mène à la perte d'autonomie. Il ne dépend pas que des gènes : l'environnement et le mode de vie comptent (D faux).", "easy"),
        ("vieillissement-egs", "Concernant l'évaluation gériatrique standardisée (EGS) :", [
            ("Elle peut être réalisée dans n'importe quelle situation et notamment en contexte aigu chez un patient hospitalisé", False),
            ("Elle permet de détecter des fragilités dans les domaines gériatriques et de mettre en place des mesures de prévention", True),
            ("Elle comprend différentes échelles validées et peut être réalisée par différents professionnels de santé", True),
            ("Le test des 5 mots permet d'évaluer les patients sur leur statut thymique", False),
            ("Il s'agit d'une évaluation globale et multidimensionnelle de la personne âgée", True),
        ], "L'EGS est une évaluation globale et multidimensionnelle, faite par plusieurs professionnels avec des échelles validées, pour repérer les fragilités et prévenir (B, C, E vrais). On ne la fait pas en pleine phase aiguë : les résultats seraient faussés (A faux). Le test des 5 mots évalue la mémoire, pas l'humeur (D faux).", "medium"),
        ("vieillissement-egs", "À propos de l'autonomie et de l'échelle ADL :", [
            ("L'échelle ADL est cotée sur 6, un patient étant autonome avec un ADL à 6/6", True),
            ("L'échelle ADL évalue notamment l'utilisation du téléphone ou encore la gestion administrative chez la personne âgée", False),
            ("Le maintien de l'autonomie chez la personne âgée est indispensable au maintien de sa qualité de vie", True),
            ("L'échelle ADL permet d'évaluer l'autonomie des patients sur les activités instrumentales de la vie quotidienne", False),
            ("Les échelles ADL et IADL sont des échelles validées au niveau international", False),
        ], "L'ADL note sur 6 les actes de base (se laver, s'habiller, aller aux toilettes, se déplacer, continence, manger) : 6/6 = autonome (A vrai), et l'autonomie conditionne la qualité de vie (C vrai). Le téléphone, les papiers et les autres activités instrumentales relèvent de l'IADL (B et D faux). E est compté faux par le corrigé officiel : retiens-le tel quel.", "medium"),
        ("sociologie-vieillissement", "Le concept de déprise en sociologie du vieillissement signifie :", [
            ("Que les personnes avançant en âge n'ont plus aucune prise sur leur environnement", False),
            ("Des trajectoires singulières façonnées par les positions occupées dans la vie sociale antérieure", True),
            ("Un changement identitaire qui peut être progressif ou brutal selon les évènements de vie", True),
            ("Que l'un des enjeux des personnes avançant en âge est le maintien de leur identité en dépit des éventuelles implications biologiques et sociales du passage du temps", True),
            ("Un processus normal dans le processus de vieillissement sans pour autant être homogène", True),
        ], "Mêmes propositions qu'en 2025. La déprise est un travail actif pour garder son identité malgré le temps qui passe : la personne réaménage ses activités, elle ne perd pas toute prise sur son environnement (A faux). Tout le reste est vrai.", "easy"),
        ("troubles-neurocognitifs", "Concernant le trouble neurocognitif mineur :", [
            ("Un trouble neurocognitif mineur ne peut pas être dû à une maladie d'Alzheimer", False),
            ("On note la présence d'un trouble cognitif objectif (déficit dans les tests cognitifs standardisés)", True),
            ("Les déficits cognitifs peuvent être en lien avec un épisode confusionnel", False),
            ("Les déficits cognitifs n'interfèrent pas avec l'accomplissement autonome des activités quotidiennes", True),
            ("Le trouble neurocognitif mineur n'est pas une maladie mais une entité syndromique", True),
        ], "Le TNC mineur est un syndrome (E vrai) : un déficit objectif aux tests (B vrai), sans retentissement sur l'autonomie (D vrai). Il peut être le tout début d'une maladie d'Alzheimer (A faux). Le déficit ne doit pas s'expliquer par une confusion : on élimine d'abord la confusion (C faux).", "medium"),
        ("troubles-neurocognitifs", "Concernant les facteurs de risque de trouble neurocognitif :", [
            ("L'hypertension artérielle", True),
            ("Une obésité en fin de vie", False),
            ("Le diabète", True),
            ("Un traumatisme crânien", True),
            ("La sédentarité", True),
        ], "HTA, diabète, traumatisme crânien et sédentarité sont des facteurs de risque modifiables de TNC. Le piège est « en fin de vie » : c'est l'obésité au milieu de la vie qui augmente le risque ; chez le sujet très âgé, c'est plutôt la perte de poids qui accompagne le déclin (B faux).", "medium"),
        ("troubles-neurocognitifs", "À propos de la mémoire :", [
            ("Un problème de récupération est en lien avec une atteinte des hippocampes", False),
            ("Les trois processus de mémorisation sont l'encodage, le stockage et la récupération", True),
            ("Un trouble de la mémoire est toujours responsable d'une perte d'autonomie dans les actes de la vie quotidienne", True),
            ("Le test des 5 mots de Dubois est utilisé pour l'évaluation de la mémoire épisodique", True),
            ("Le test MMSE (Mini-Mental State Examination) est un test dédié exclusivement à l'évaluation de la mémoire", False),
        ], "Encodage, stockage, récupération (B vrai) ; les 5 mots de Dubois testent la mémoire épisodique (D vrai). L'hippocampe sert à stocker : un trouble de récupération, que l'indice corrige, oriente plutôt vers le lobe frontal (A faux). Le MMSE est un test global : orientation, attention, langage, praxies… (E faux). Attention : C est compté VRAI par le corrigé officiel, alors que le TNC mineur est justement un trouble cognitif sans perte d'autonomie. Retiens la réponse du corrigé pour ce QCM, sans la généraliser.", "hard"),
        ("nutrition-denutrition", "Concernant la nutrition et le vieillissement (1/3) :", [
            ("La formule de Chumlea permet d'évaluer la taille d'un sujet en incapacité de tenir debout", True),
            ("Chez les sujets âgés, la maigreur est définie par un IMC < 22", True),
            ("Chez les sujets âgés, la maigreur est définie par un IMC > 29,9", False),
            ("La force musculaire peut être évaluée chez les sujets âgés par le test de lever de chaise", True),
            ("Il est recommandé chez les sujets âgés en ville (non hospitalisés, non en EHPAD) de surveiller le poids tous les 3 mois", False),
        ], "La formule de Chumlea estime la taille à partir de la hauteur talon-genou (A vrai). Après 70 ans, maigreur = IMC < 22 (B vrai) ; un IMC > 29,9, c'est l'obésité (C faux). Le lever de chaise teste la force (D vrai). E est compté faux par le corrigé officiel : en ville, on pèse la personne à chaque consultation.", "medium"),
        ("nutrition-denutrition", "Concernant la nutrition et le vieillissement (2/3) :", [
            ("Les apports en protéines recommandés chez les sujets âgés sont de 0,5 g/kg/j", False),
            ("Les apports énergétiques recommandés chez les sujets âgés sont de 30 kcal/kg/j", True),
            ("Une perte de poids de 10 % en 6 mois est une conséquence attendue du vieillissement", False),
            ("Lors du vieillissement, les besoins nutritionnels des personnes âgées diminuent", False),
            ("Les apports énergétiques recommandés chez les sujets âgés sont de 20 kcal/kg/j", False),
        ], "Besoins de la personne âgée : 30 à 40 kcal/kg/j (B vrai, E faux) et 1 à 1,2 g/kg/j de protéines (A faux). Les besoins ne diminuent pas avec l'âge (D faux). Perdre 10 % de son poids en 6 mois n'a rien de normal : c'est un critère de dénutrition (C faux).", "medium"),
        ("nutrition-denutrition", "Concernant la nutrition et le vieillissement (3/3) :", [
            ("Les objectifs d'activité physique sont une activité d'intensité modérée, d'environ 30 minutes ou plus, la plupart des jours de la semaine", True),
            ("Le MNA est un score de dépistage de l'obésité", False),
            ("La dénutrition concerne 30 à 70 % des sujets âgés en hospitalisation", True),
            ("Un MNA < 17 signe un bon état nutritionnel", False),
            ("La dénutrition est un facteur de risque d'infection", True),
        ], "Activité modérée environ 30 min la plupart des jours (A vrai). Le MNA dépiste la dénutrition, pas l'obésité (B faux) : < 17 = dénutrition, 17-23,5 = à risque, 24-30 = normal (D faux). La dénutrition touche 30 à 70 % des hospitalisés (C vrai) et favorise les infections (E vrai).", "medium"),
        ("marche-equilibre-chutes", "À propos des chutes :", [
            ("La vitesse de marche n'influence pas le risque de chute", False),
            ("Le risque de chute est plus fréquent quand on est déjà tombé", True),
            ("À 85 ans, une personne sur deux chute", True),
            ("Il n'y a pas davantage d'institutionnalisation après une chute", False),
            ("Le vieillissement physiologique est à l'origine d'un risque de chute", True),
        ], "Une marche lente prédit les chutes (A faux). Avoir déjà chuté est le premier facteur de risque (B vrai) ; à 85 ans, une personne sur deux chute (C vrai) ; le vieillissement normal y prédispose (E vrai). Une chute augmente le risque d'entrée en institution (D faux ; le sujet officiel écrit « d'avantage »).", "easy"),
        ("marche-equilibre-chutes", "Le risque de chute augmente :", [
            ("Si on a des troubles exécutifs", True),
            ("Si on n'a pas de sarcopénie", False),
            ("Si on prend un traitement antihypertenseur", True),
            ("Si on a de l'ostéoporose", True),
            ("Si on est un homme", False),
        ], "Troubles exécutifs, antihypertenseurs (hypotension orthostatique) et ostéoporose augmentent le risque (A, C, D vrais). C'est la présence d'une sarcopénie qui fait chuter (B faux). Les femmes chutent davantage (E faux).", "medium"),
        ("marche-equilibre-chutes", "Parmi les tests réalisés à l'examen clinique, lesquels permettent de déceler un trouble de l'équilibre ?", [
            ("Le Mini Mental State (MMS)", False),
            ("Le test d'hypotension orthostatique", False),
            ("La manœuvre de Romberg", True),
            ("Le « Timed Up and Go test »", False),
            ("L'ECG", False),
        ], "Seule la manœuvre de Romberg est retenue comme test d'équilibre (C vrai). Le MMS teste la cognition, l'hypotension orthostatique et l'ECG cherchent une cause de chute (A, B, E faux). D est compté faux par le corrigé officiel : le Timed Up and Go mesure la mobilité globale et le risque de chute.", "hard"),
        ("pharmacologie-iatrogenie", "Concernant l'iatrogénie :", [
            ("Un évènement iatrogène médicamenteux ne peut pas survenir suite à un dysfonctionnement du circuit du médicament", False),
            ("Elle peut être liée à un acte chirurgical", True),
            ("Elle peut être due à un médicament utilisé correctement", True),
            ("Elle ne concerne que les médicaments", False),
            ("Une erreur de diagnostic peut être considérée comme de l'iatrogénie", True),
        ], "L'iatrogénie regroupe tout ce qui est causé par les soins : un acte chirurgical, une erreur de diagnostic, un médicament bien utilisé (B, C, E vrais). Elle ne se limite donc pas aux médicaments (D faux), et une erreur dans le circuit du médicament (prescription, dispensation, administration) en fait partie (A faux).", "easy"),
        ("pharmacologie-iatrogenie", "Concernant les évènements ou effets indésirables :", [
            ("Un syndrome de sevrage suite à l'arrêt brutal d'un traitement anxiolytique peut être considéré comme un effet indésirable", True),
            ("Une rétention urinaire sous anticholinergique ayant nécessité un sondage et prolongé de 3 jours l'hospitalisation est un effet indésirable grave", True),
            ("Une réaction allergique sévère (choc anaphylactique à la pénicilline) peut être un effet indésirable grave", True),
            ("On préjuge d'un lien de cause à effet quand on parle d'évènement indésirable", False),
            ("Une hémorragie digestive sous anticoagulant utilisé à dose usuelle peut être considérée comme un effet indésirable", True),
        ], "Un effet indésirable est grave s'il prolonge l'hospitalisation ou met la vie en jeu (B et C vrais). Le sevrage et l'hémorragie sous anticoagulant à dose normale sont des effets indésirables (A et E vrais). L'évènement indésirable est constaté sans préjuger de sa cause ; c'est l'effet indésirable qui suppose un lien avec le médicament (D faux).", "medium"),
        ("environnement-social-aides", "À propos de la prise en charge sociale (1/3) :", [
            ("L'APA participe au financement du coût d'une admission en EHPAD", True),
            ("Les EHPAD peuvent proposer des temps de répit pour soulager les aidants", True),
            ("L'APA peut être accordée à une personne évaluée GIR 3", True),
            ("Le 3977 est un numéro d'appel pour signaler la maltraitance des personnes âgées", True),
            ("La caisse de retraite est compétente pour attribuer l'APA", False),
        ], "L'APA (à domicile ou en établissement) est accordée de GIR 1 à GIR 4 (A et C vrais). Les EHPAD proposent de l'hébergement temporaire pour le répit des aidants (B vrai). Le 3977 = maltraitance des personnes âgées (D vrai). L'APA est attribuée par le conseil départemental, pas par la caisse de retraite (E faux).", "medium"),
        ("environnement-social-aides", "À propos de la prise en charge sociale (2/3) :", [
            ("C'est le notaire qui décide de la personne chargée de la représentation d'une personne vulnérable", False),
            ("L'auxiliaire de vie peut aider ou préparer les repas", True),
            ("Les demandes d'accueil de jour peuvent se faire par Via Trajectoire", True),
            ("Seuls les travailleurs sociaux sont autorisés à signaler une situation de maltraitance", False),
            ("La grille AGGIR permet de mesurer le degré d'autonomie", True),
        ], "C'est le juge des contentieux de la protection qui désigne le représentant, pas le notaire (A faux). L'auxiliaire de vie aide aux repas (B vrai) ; l'accueil de jour se demande sur Via Trajectoire (C vrai) ; la grille AGGIR mesure l'autonomie (E vrai). Tout le monde peut signaler une maltraitance (D faux).", "medium"),
        ("environnement-social-aides", "À propos de la prise en charge sociale (3/3) :", [
            ("L'aide sociale à l'hébergement (ASH) n'est pas récupérable sur la succession", False),
            ("La tutelle est le premier degré de protection", False),
            ("Le reste à charge d'une aide financière rattachée à la dépendance est déductible des impôts", True),
            ("« Via Trajectoire » donne les disponibilités des établissements en temps réel", False),
            ("Le degré de dépendance permet de repérer le dispositif qui peut être sollicité", True),
        ], "L'ASH est récupérable sur la succession (A faux). La protection va de la sauvegarde de justice à la curatelle puis à la tutelle, qui est la plus lourde (B faux). Le reste à charge lié à la dépendance ouvre droit à un avantage fiscal (C vrai). Via Trajectoire ne donne pas les places en temps réel (D faux). Le GIR oriente vers le bon dispositif (E vrai).", "hard"),
        ("environnement-social-aides", "Mme R., 87 ans, vit seule ; son médecin l'évalue GIR 1 et conseille une demande d'APA. Ses enfants veulent pouvoir la représenter et se renseignent sur l'entrée en EHPAD. Concernant cette situation :", [
            ("La plateforme Via Trajectoire contient le dossier de demande d'admission en EHPAD dématérialisé", True),
            ("Les unités protégées permettent l'accueil de personnes en grande dépendance", True),
            ("Les enfants d'une personne peuvent la représenter grâce à l'habilitation familiale", True),
            ("Une personne GIR 1 est tout à fait autonome", False),
            ("Ce sont les mairies qui financent l'APA", False),
        ], "Via Trajectoire porte le dossier d'admission en EHPAD (A vrai) ; les unités protégées accueillent les personnes très dépendantes ou avec troubles cognitifs (B vrai) ; l'habilitation familiale permet aux enfants de représenter leur parent (C vrai). GIR 1 = dépendance totale, l'inverse de l'autonomie (D faux). L'APA est financée par le département (E faux).", "easy"),
        ("douleur-personne-agee", "Concernant l'évaluation de la douleur chez la personne âgée :", [
            ("Une douleur peut se manifester chez la personne âgée par un syndrome confusionnel", True),
            ("Le fécalome est rare chez la personne âgée", False),
            ("L'échelle Doloplus est principalement utilisée pour les douleurs chroniques", True),
            ("L'échelle EVA est l'outil recommandé en première intention en gériatrie", False),
            ("Le questionnaire DN4 n'est pas utilisable chez les personnes âgées ayant des troubles de la communication", False),
        ], "Chez la personne âgée, une douleur peut se cacher derrière une confusion (A vrai). Le fécalome est fréquent (B faux). Doloplus sert surtout aux douleurs chroniques (C vrai). Si la personne communique, on préfère l'échelle verbale simple à l'EVA (D faux). E est compté faux par le corrigé officiel : le DN4 reste utilisable.", "medium"),
    ],
    "uec-13": [
        ("cm1-2-intro-sociologie-sante", "À propos des critères de définition d'un fait social :", [
            ("Le critère d'extériorité", True),
            ("Le critère de coercition", True),
            ("Le critère de régulation", False),
            ("Le critère de généralité", True),
            ("Le critère d'historicité", True),
        ], "Pour Durkheim, un fait social est extérieur à l'individu, s'impose à lui (coercition), est général dans le groupe et historique (il a une histoire). La « régulation » n'en fait pas partie (C faux).", "easy"),
        ("cm1-2-intro-sociologie-sante", "Selon Pierre Bourdieu, des capitaux désignent des différenciations entre les groupes sociaux. Lesquels ?", [
            ("Le capital symbolique", True),
            ("Le capital social", True),
            ("Le capital biologique", False),
            ("Le capital culturel", True),
            ("Le capital économique", True),
        ], "Les 4 capitaux de Bourdieu : économique (argent, patrimoine), culturel (diplômes, savoirs), social (réseau) et symbolique (prestige, reconnaissance). Il n'y a pas de capital « biologique » (C faux).", "easy"),
        ("cm4-5-socialisations-corps-parcours", "À propos du concept de genre en sociologie, il s'agit :", [
            ("D'un déterminant social de santé", True),
            ("D'une catégorie sociale", True),
            ("D'une différenciation sociale par l'apprentissage des rôles sociaux", True),
            ("D'un titre", False),
            ("D'une situation matrimoniale", False),
        ], "Le genre est une catégorie sociale, construite par l'apprentissage des rôles masculins et féminins, et c'est un déterminant social de santé (A, B, C vrais). Ce n'est ni un titre (Monsieur/Madame) ni une situation matrimoniale (D et E faux).", "easy"),
        ("cm4-5-socialisations-corps-parcours", "L'hexis corporelle est une manifestation incorporée de l'habitus. Elle permet d'identifier :", [
            ("Des normes corporelles", True),
            ("Des cultures somatiques", True),
            ("Des manières différenciées de verbaliser des symptômes", True),
            ("Un idéal-type", False),
            ("Des appartenances de classe", True),
        ], "L'hexis corporelle, c'est l'habitus inscrit dans le corps : elle révèle des normes corporelles, des cultures somatiques, des façons de dire ses symptômes et l'appartenance de classe (A, B, C, E vrais). L'idéal-type est un outil de méthode de Max Weber, sans rapport (D faux).", "medium"),
        ("cm6-inegalites-sociales-sante", "À propos du gradient social de santé :", [
            ("C'est une norme", False),
            ("C'est un comportement à risque", False),
            ("C'est l'association entre la position dans la hiérarchie sociale et l'état de santé", True),
            ("C'est le locus de contrôle", False),
            ("Il est différent selon le genre", True),
        ], "Le gradient social de santé décrit le fait que la santé s'améliore à chaque marche de l'échelle sociale (C vrai), et il n'est pas le même chez les hommes et les femmes (E vrai). Ce n'est ni une norme, ni un comportement, ni le locus de contrôle (A, B, D faux).", "easy"),
        ("grille-concepts-cles-uec13", "À propos du concept de déviance en sociologie :", [
            ("Il peut engendrer des sanctions sociales", True),
            ("Il désigne une conduite, un comportement ou une attitude qui s'écarte des normes sociales en vigueur", True),
            ("Il s'oppose aux règles", False),
            ("Il est fixe selon les époques et les lieux, la déviance ne varie pas", False),
            ("C'est une norme", False),
        ], "La déviance est un comportement qui s'écarte des normes en vigueur et qui peut être sanctionné (A et B vrais). Elle se définit par rapport aux normes, elle n'est pas « contre les règles » en soi (C faux), elle varie selon les époques et les lieux (D faux) et ce n'est pas une norme (E faux).", "medium"),
        ("anthropo-3-pluralisme-interculturalite", "À propos du pluralisme thérapeutique :", [
            ("C'est une pratique répandue dans une société très sanitarisée", True),
            ("C'est une obligation", False),
            ("C'est une spécialité médicale", False),
            ("C'est un modèle scientifique médical", False),
            ("C'est le recours à plusieurs types de modèles thérapeutiques (biomédical, tradipraticiens, soins non conventionnels)", True),
        ], "Le pluralisme thérapeutique, c'est le fait de circuler entre plusieurs recours (biomédecine, tradipraticiens, soins non conventionnels), et c'est courant même dans une société très médicalisée comme la nôtre (A et E vrais). Ce n'est ni une obligation, ni une spécialité, ni un modèle scientifique (B, C, D faux).", "easy"),
        ("cm6-inegalites-sociales-sante", "À propos des déterminants sociaux de santé :", [
            ("La socialisation", True),
            ("La catégorie socioprofessionnelle", True),
            ("La résilience", False),
            ("L'hygiène", False),
            ("Le genre", True),
        ], "Socialisation, catégorie socioprofessionnelle et genre sont des déterminants sociaux de santé (A, B, E vrais). La résilience (capacité individuelle à rebondir) et l'hygiène ne sont pas des déterminants sociaux (C et D faux).", "medium"),
        ("anthropo-3-pluralisme-interculturalite", "Parmi ces modèles, lesquels sont des modèles étiologiques définis par l'anthropologue François Laplantine ?", [
            ("Le modèle ontologique", True),
            ("Le modèle prophylactique", False),
            ("Le modèle réflexif", False),
            ("Le modèle additif", True),
            ("Le modèle endogène", True),
        ], "Laplantine range ses modèles étiologiques en couples : ontologique / relationnel, exogène / endogène, additif / soustractif, maléfique / bénéfique. « Prophylactique » et « réflexif » n'en font pas partie (B et C faux).", "medium"),
        ("anthropo-3-pluralisme-interculturalite", "En anthropologie, un « idiome de détresse » renvoie :", [
            ("À un diagnostic psychiatrique", False),
            ("À un genre", False),
            ("À une manière culturelle d'exprimer sa plainte", True),
            ("À une étiologie", False),
            ("À une représentation sociale", False),
        ], "Un idiome de détresse est une façon, codée par la culture, d'exprimer sa souffrance (C vrai), par exemple « j'ai mal partout ». Ce n'est ni un diagnostic, ni un genre, ni une cause de maladie, ni une représentation sociale (A, B, D, E faux).", "easy"),
    ],
    "uec-24": [
        ("uec24-s3", "Concernant la définition de la psychiatrie :", [
            ("Elle s'occupe exclusivement des troubles neurologiques", False),
            ("Elle a pour objet la prévention, le diagnostic et le traitement des maladies mentales", True),
            ("Elle se base essentiellement sur les résultats d'imagerie cérébrale", False),
            ("Elle s'intéresse aussi à la biologie du cerveau", True),
            ("C'est une branche de la psychologie clinique", False),
        ], "La psychiatrie est la branche de la médecine (pas de la psychologie, E faux) qui prévient, diagnostique et traite les maladies mentales (B vrai), en s'intéressant aussi à la biologie du cerveau (D vrai). Elle ne s'occupe pas des troubles neurologiques (A faux) et son diagnostic est clinique, pas fondé sur l'imagerie (C faux).", "easy"),
        ("uec24-s4", "À propos de la maladie mentale :", [
            ("C'est une pathologie de la liberté et de la relation", True),
            ("Elle peut priver le malade de son libre arbitre", True),
            ("Elle est toujours visible au scanner cérébral", False),
            ("Elle fait rarement peur à la société", False),
            ("Elle est systématiquement liée à un comportement criminel", False),
        ], "La maladie mentale touche la liberté et la relation aux autres, et peut priver du libre arbitre (A et B vrais). Le scanner est le plus souvent normal (C faux). Elle fait peur et elle est stigmatisée (D faux), alors que les malades sont plus souvent victimes qu'auteurs de violence (E faux).", "easy"),
        ("uec24-s3", "Concernant Philippe Pinel :", [
            ("Il a inventé l'électroconvulsivothérapie", False),
            ("Il a brisé les chaînes des aliénés à Bicêtre", True),
            ("Il a rédigé le DSM-1 (classification des maladies mentales)", False),
            ("Il a été le premier à parler de neuropsychiatrie", False),
            ("Il a instauré la loi Esquirol de 1838", False),
        ], "Pinel est connu pour avoir libéré les aliénés de leurs chaînes à Bicêtre en 1793 (B vrai). L'électroconvulsivothérapie date de 1938 (Cerletti et Bini), le DSM-1 de 1952 (Association américaine de psychiatrie), et la loi de 1838 porte le nom de son élève Esquirol (A, C, D, E faux).", "easy"),
        ("uec24-s3", "À propos de la loi du 30 juin 1838 (Esquirol) :", [
            ("Elle autorise la création d'un asile par département", True),
            ("Elle réglemente l'internement des malades mentaux", False),
            ("Elle institue uniquement le placement d'office", False),
            ("Elle est à l'origine du DSM (classification des maladies mentales)", False),
            ("Elle interdit l'intervention des familles dans le placement", False),
        ], "La loi Esquirol crée un asile par département (A vrai). Elle prévoit deux placements : d'office (par le préfet) et volontaire (à la demande de la famille), donc pas uniquement d'office (C faux) et pas sans les familles (E faux). Elle n'a rien à voir avec le DSM (D faux). Attention : B est compté FAUX par le corrigé officiel, alors que la loi encadrait bien ces placements. Retiens la réponse du corrigé.", "hard"),
        ("uec24-s6", "Concernant le repérage ou dépistage en addictologie :", [
            ("Le repérage chez un mineur est peu contributif", False),
            ("Il faut toujours repérer lors d'une consultation, même pour un motif autre que l'addiction", True),
            ("Le repérage repose sur des questionnaires longs qui freinent sa qualité", False),
            ("Si le repérage est négatif, on doit le proposer de nouveau au moins une fois par an", True),
            ("Grâce au repérage, le diagnostic d'addiction est posé", False),
        ], "On repère à chaque consultation, quel que soit le motif (B vrai), et on recommence au moins une fois par an si c'est négatif (D vrai). Le repérage est utile dès l'adolescence (A faux), il repose sur des questionnaires courts comme le DETA (C faux) et il ne pose pas le diagnostic : il oriente vers une évaluation (E faux).", "medium"),
        ("uec24-s5", "Concernant les consultations jeunes consommateurs (CJC) :", [
            ("Elles assurent le repérage précoce des usages nocifs", True),
            ("Elles accueillent uniquement les usagers", False),
            ("Elles proposent un suivi aux familles d'usagers", True),
            ("Elles font partie du secteur médico-social", True),
            ("Elles sont payantes selon un forfait annuel", False),
        ], "Les CJC repèrent tôt les usages nocifs (A vrai), reçoivent aussi les familles (B faux, C vrai) et font partie du médico-social (D vrai). Elles sont gratuites et anonymes (E faux).", "easy"),
        ("uec24-s6", "Concernant l'alcool :", [
            ("Une unité standard d'alcool comprend 10 g d'alcool pur", True),
            ("Une unité standard d'alcool se mesure par verre de 10 centilitres", False),
            ("Le trouble de l'usage d'alcool est plus fréquent chez l'homme", True),
            ("La prise en charge du patient dépendant à l'alcool est plus facile comparée à une addiction à une substance illicite", False),
            ("Le patient doit arrêter la consommation d'alcool en six mois maximum pour être sûr de ne pas rechuter", False),
        ], "1 verre standard = 10 g d'alcool pur (A vrai), quel que soit le volume : 25 cL de bière, 10 cL de vin ou 3 cL d'alcool fort (B faux). Le trouble est plus fréquent chez l'homme (C vrai). L'alcool n'est pas plus facile à soigner qu'une drogue illicite (D faux), et il n'y a pas de délai imposé : on avance au rythme du patient (E faux).", "medium"),
        ("uec24-s6", "Concernant le cannabis :", [
            ("Le cannabis comprend du tétrahydrocannabinol (THC), qui est la principale substance psychoactive", True),
            ("Le cannabis est responsable des mêmes effets aigus chez tous les individus", False),
            ("Plus le rapport THC/CBD (cannabidiol) est élevé, plus le cannabis est puissant", True),
            ("La réduction de la consommation peut être un objectif du suivi", True),
            ("L'irritabilité et l'anorexie sont fréquentes en cas de sevrage", True),
        ], "Proche de l'annale 2025. Le THC est la substance psychoactive principale, et plus il domine le CBD, plus le cannabis est fort (A et C vrais). Réduire peut être un objectif (D vrai) ; irritabilité et perte d'appétit sont fréquentes au sevrage (E vrai). Les effets varient d'une personne à l'autre (B faux).", "easy"),
        ("uec24-s1", "Concernant le secteur de psychiatrie infanto-juvénile :", [
            ("Le terme secteur désigne un territoire géographique", True),
            ("Le terme secteur désigne un tarif dont les familles devront s'acquitter pour les soins", False),
            ("Les familles accèdent aux soins en CMP (centre médico-psychologique) sans avancer de paiement", True),
            ("Le secteur de psychiatrie infanto-juvénile est organisé selon un parcours gradué de soins", True),
            ("Les équipes qui composent le secteur comprennent uniquement des psychologues et des médecins", False),
        ], "Le secteur est un territoire géographique, pas un tarif (A vrai, B faux). Au CMP, les soins sont sans avance de frais (C vrai), dans un parcours gradué (D vrai). Les équipes sont pluriprofessionnelles : infirmiers, orthophonistes, psychomotriciens, éducateurs, assistants sociaux… (E faux).", "easy"),
        ("uec24-s2", "À propos des modalités de soins en psychiatrie de l'enfant et de l'adolescent :", [
            ("L'approche est multidimensionnelle", True),
            ("Les équipes sont pluriprofessionnelles", True),
            ("La psychothérapie est la seule modalité de soins proposée", False),
            ("Les médicaments psychotropes font partie de l'arsenal thérapeutique", True),
            ("Les rééducations (orthophonie, psychomotricité, ergothérapie) occupent une place importante dans les soins proposés", True),
        ], "Le soin de l'enfant est multidimensionnel et pluriprofessionnel (A et B vrais) : psychothérapies, mais aussi psychotropes et rééducations (D et E vrais). La psychothérapie n'est donc pas la seule modalité (C faux).", "easy"),
    ],
}

# Encadrés « Le prof demande (2026) » ajoutés à la fin du chapitre concerné.
CALLOUTS = {
    "uec-9": {
        "uec9-s1": "> **Le prof demande** (2026) Les **1000 jours** vont de la **grossesse aux 2 ans** (pas « les 3 premières années après la naissance ») et relient la santé du tout-petit aux maladies de l'adulte = VRAI. Le pédiatre exerce **à l'hôpital et en libéral**, jusqu'aux **18 ans** de l'enfant (pas 15) ; aucun enfant n'est **obligé** d'être suivi par un pédiatre. La PMI reçoit **sans rendez-vous** et repère l'**enfance en danger** = VRAI ; « à l'hôpital », « en CM1-CM2 », « créée après le COVID » = FAUX (centres du département, école **maternelle**, **1945**).",
        "uec9-s2": "> **Le prof demande** (2026) Apgar : fréquence cardiaque, respiration, tonus, réactivité, coloration : **les 5 sont vrais**. Prématurité = **avant 37 SA** et réflexes archaïques présents chez le nouveau-né normal = VRAI. « Hyperextension des 4 membres » = FAUX (il est en **flexion**) ; « PAG = RCIU » = FAUX ; « le périmètre crânien ne sert qu'après 6 mois » = FAUX (on le mesure **dès la naissance**).",
        "uec9-s3": "> **Le prof demande** (2026) **50 cm** à la naissance, **100 cm à 4 ans**, **5 cm/an** entre 4 et 12 ans, **accélération** à la puberté = VRAI. « La taille finale ne dépend pas de celle des parents » = FAUX (taille **cible parentale**).",
        "uec9-s4": "> **Le prof demande** (2026) Précoce chez la fille **avant 8 ans**, influencée par le **sport** = VRAI. « Plus précoce chez les garçons » = FAUX ; « 1er signe chez la fille = pilosité axillaire » = FAUX (ce sont les **seins**) ; « retardée chez le garçon si rien à 12 ans » = FAUX (**14 ans**).",
        "uec9-s5": "> **Le prof demande** (2026) Motricité : assis **avant 9 mois**, marche en moyenne vers **12-15 mois**, l'environnement familial compte = VRAI ; « le 4 pattes précède toujours la marche » = FAUX (certains n'y passent jamais) ; « pas de course avant 3 ans » = FAUX. Langage : gazouillis **avant** babillage, premiers mots vers **12-15 mois**, la **compréhension précède l'expression**, l'environnement compte = VRAI ; « phrase sujet-verbe-complément à 2 ans » = FAUX (à 2 ans, **2 mots associés**).",
        "uec9-s6": "> **Le prof demande** (2026) Couchage : partager la **chambre** (pas le lit) jusqu'à **6 mois** = VRAI ; « chambre à 22-24 °C » = FAUX (pièce **pas trop chauffée**, vers **18-20 °C**) ; « couette contre le froid » = FAUX (**turbulette**) ; « sur le ventre » = FAUX ; « tétine interdite » = FAUX (elle est **protectrice**). Fièvre : **> 38 °C**, 1er signe d'infection, risque de **convulsion fébrile** = VRAI ; « plus souvent bactérienne » = FAUX (surtout **virale**) ; « toujours à traiter » = FAUX (on traite l'**inconfort**, pas le chiffre).",
    },
    "uec-10": {
        "vieillissement-egs": "> **Le prof demande** (2026) Vieillissement : processus **lent et physiologique** qui modifie la structure des organes, accéléré par les maladies chroniques, avec une forme **pathologique** (perte d'autonomie) = VRAI ; « uniquement génétique » = FAUX. EGS : **globale et multidimensionnelle**, faite par plusieurs professionnels avec des échelles validées, pour **repérer les fragilités et prévenir** = VRAI ; « faisable n'importe quand, même en phase aiguë » = FAUX ; « le test des 5 mots évalue l'humeur » = FAUX (il teste la **mémoire**). ADL : **cotée sur 6**, autonome à **6/6** = VRAI ; « l'ADL évalue le téléphone, les papiers, les activités instrumentales » = FAUX (c'est l'**IADL**). « ADL et IADL validées au niveau international » est compté **FAUX** par le corrigé officiel.",
        "pharmacologie-iatrogenie": "> **Le prof demande** (2026) L'iatrogénie peut venir d'un **acte chirurgical**, d'une **erreur de diagnostic**, d'un médicament **bien utilisé** ou d'une erreur dans le **circuit du médicament** = VRAI ; « elle ne concerne que les médicaments » = FAUX. Sevrage après arrêt brutal d'un anxiolytique, rétention urinaire sous anticholinergique qui **prolonge l'hospitalisation** (= **grave**), choc anaphylactique, hémorragie sous anticoagulant à dose normale = effets indésirables, VRAI. « Parler d'**évènement** indésirable suppose un lien de cause » = FAUX : c'est l'**effet** indésirable qui suppose le lien.",
        "troubles-neurocognitifs": "> **Le prof demande** (2026) TNC mineur : déficit **objectif** aux tests, **sans retentissement** sur l'autonomie, c'est un **syndrome** = VRAI ; « ne peut pas être dû à un Alzheimer » = FAUX (c'est souvent son **début**) ; « peut s'expliquer par une confusion » = FAUX. Facteurs de risque : **HTA, diabète, traumatisme crânien, sédentarité** = VRAI ; « obésité en **fin** de vie » = FAUX. Mémoire : encodage, stockage, récupération ; 5 mots de Dubois = mémoire **épisodique** = VRAI ; « problème de récupération = hippocampe » = FAUX ; « le MMSE ne teste que la mémoire » = FAUX (test **global**). Bizarrerie du corrigé : « un trouble de mémoire entraîne toujours une perte d'autonomie » y est compté **VRAI**.",
        "nutrition-denutrition": "> **Le prof demande** (2026) VRAI : formule de **Chumlea** (taille d'une personne qui ne tient pas debout), maigreur = **IMC < 22**, force testée par le **lever de chaise**, besoins = **30 kcal/kg/j**, activité **modérée ~30 min** la plupart des jours, dénutrition chez **30 à 70 %** des hospitalisés, dénutrition = **risque d'infection**. FAUX : « maigreur = IMC > 29,9 », « peser tous les 3 mois en ville » (selon le corrigé), « protéines 0,5 g/kg/j » (**1 à 1,2**), « 20 kcal/kg/j », « perdre 10 % en 6 mois, c'est normal » (c'est un **critère de dénutrition**), « les besoins diminuent avec l'âge », « le MNA dépiste l'obésité », « MNA < 17 = bon état » (**< 17 = dénutrition**).",
        "marche-equilibre-chutes": "> **Le prof demande** (2026) 1 personne sur 2 chute à 85 ans, le risque est plus grand **si on est déjà tombé**, le vieillissement normal y prédispose = VRAI ; « la vitesse de marche ne joue pas » et « pas davantage d'entrée en institution après une chute » = FAUX. Le risque augmente avec les **troubles exécutifs**, les **antihypertenseurs**, l'**ostéoporose** = VRAI ; « sans sarcopénie » et « être un homme » = FAUX. Test d'**équilibre** : seule la manœuvre de **Romberg** = VRAI ; MMS, hypotension orthostatique, ECG et (selon le corrigé) Timed Up and Go = FAUX.",
        "sociologie-vieillissement": "> **Le prof demande** (2026) Exactement les **mêmes propositions** qu'en 2025, avec les mêmes réponses : seule « plus aucune prise sur leur environnement » est FAUSSE.",
        "environnement-social-aides": "> **Le prof demande** (2026) VRAI : l'**APA** aide aussi à payer l'EHPAD et va de **GIR 1 à 4** (donc GIR 3 oui) ; **séjours de répit** en EHPAD ; **3977** = maltraitance des personnes âgées ; l'auxiliaire de vie fait les repas ; accueil de jour et dossier d'EHPAD sur **Via Trajectoire** ; la grille **AGGIR** mesure l'autonomie et oriente vers le bon dispositif ; les **unités protégées** accueillent les grandes dépendances ; le reste à charge de la dépendance donne un **avantage fiscal** ; les enfants représentent leur parent par l'**habilitation familiale**. FAUX : APA attribuée par la **caisse de retraite** ou payée par les **mairies** (c'est le **département**) ; le **notaire** choisit le représentant (c'est le **juge**) ; seuls les travailleurs sociaux peuvent signaler une maltraitance (**tout le monde** peut) ; l'ASH n'est pas récupérable sur la succession (elle **l'est**) ; la tutelle est le 1er degré (c'est la **sauvegarde de justice**) ; Via Trajectoire en **temps réel** ; GIR 1 = autonome (**dépendance totale**).",
        "douleur-personne-agee": "> **Le prof demande** (2026) La douleur peut se traduire par une **confusion** ; **Doloplus** sert surtout aux douleurs **chroniques** = VRAI. FAUX : « le fécalome est rare » (il est **fréquent**) ; « l'EVA en 1re intention » (on préfère l'**échelle verbale simple**) ; « le DN4 est inutilisable si la personne communique mal » (compté faux par le corrigé).",
    },
    "uec-13": {
        "cm1-2-intro-sociologie-sante": "> **Le prof demande** (2026) Critères du **fait social** (Durkheim) : **extériorité, coercition, généralité, historicité** = VRAI ; « régulation » = FAUX. Capitaux de **Bourdieu** : **économique, culturel, social, symbolique** = VRAI ; « biologique » = FAUX.",
        "cm4-5-socialisations-corps-parcours": "> **Le prof demande** (2026) Le **genre** est une **catégorie sociale**, une différenciation par l'**apprentissage des rôles** et un **déterminant social de santé** = VRAI ; « un titre », « une situation matrimoniale » = FAUX. L'**hexis corporelle** révèle des **normes corporelles**, des **cultures somatiques**, des façons de **dire ses symptômes** et l'**appartenance de classe** = VRAI ; « un idéal-type » = FAUX (outil de méthode de **Weber**).",
        "cm6-inegalites-sociales-sante": "> **Le prof demande** (2026) Le **gradient social de santé** = le lien entre la **position dans la hiérarchie sociale** et l'**état de santé**, et il **diffère selon le genre** = VRAI ; « une norme », « un comportement à risque », « le locus de contrôle » = FAUX. Déterminants sociaux de santé : **socialisation, catégorie socioprofessionnelle, genre** = VRAI ; « résilience », « hygiène » = FAUX.",
        "anthropo-3-pluralisme-interculturalite": "> **Le prof demande** (2026) **Pluralisme thérapeutique** = recourir à **plusieurs modèles** de soins (biomédecine, tradipraticiens, soins non conventionnels), **courant même dans une société très médicalisée** = VRAI ; « une obligation », « une spécialité médicale », « un modèle scientifique » = FAUX. Modèles de **Laplantine** : **ontologique, additif, endogène** = VRAI ; « prophylactique », « réflexif » = FAUX. **Idiome de détresse** = une **manière culturelle d'exprimer sa plainte** = VRAI ; « un diagnostic psychiatrique », « un genre », « une étiologie », « une représentation sociale » = FAUX.",
        "grille-concepts-cles-uec13": "> **Le prof demande** (2026) La **déviance** = une conduite qui **s'écarte des normes** en vigueur et peut entraîner des **sanctions sociales** = VRAI ; « elle s'oppose aux règles », « elle est fixe dans le temps et l'espace », « c'est une norme » = FAUX (elle **varie** selon les époques et les lieux).",
    },
    "uec-24": {
        "uec24-s1": "> **Le prof demande** (2026) Le **secteur** = un **territoire géographique**, organisé en **parcours gradué**, et le **CMP** ne demande **aucune avance de frais** = VRAI ; « un tarif », « que des psychologues et des médecins » = FAUX (équipes **pluriprofessionnelles**).",
        "uec24-s2": "> **Le prof demande** (2026) Soins de l'enfant : approche **multidimensionnelle**, équipes **pluriprofessionnelles**, **psychotropes** possibles, **rééducations** (orthophonie, psychomotricité, ergothérapie) importantes = VRAI ; « la psychothérapie est la seule modalité » = FAUX.",
        "uec24-s3": "> **Le prof demande** (2026) La **psychiatrie** = branche de la **médecine** qui prévient, diagnostique et traite les maladies mentales, en s'intéressant aussi à la **biologie du cerveau** = VRAI ; « que les troubles neurologiques », « fondée sur l'imagerie », « branche de la psychologie » = FAUX. **Pinel** a **libéré les aliénés de leurs chaînes à Bicêtre** = VRAI ; il n'a inventé ni l'électrochoc, ni le DSM, ni la loi de 1838 (c'est son élève **Esquirol**). Loi du **30 juin 1838** : **un asile par département** = VRAI ; « uniquement le placement d'office », « à l'origine du DSM », « interdit aux familles de demander le placement » = FAUX. Attention : « elle réglemente l'internement » est compté **FAUX** par le corrigé officiel, alors que la loi encadrait bien les placements.",
        "uec24-s4": "> **Le prof demande** (2026) La maladie mentale est une « **pathologie de la liberté et de la relation** » qui peut **priver du libre arbitre** = VRAI ; « toujours visible au scanner », « fait rarement peur », « toujours liée à la criminalité » = FAUX.",
        "uec24-s5": "> **Le prof demande** (2026) **CJC** : repérage précoce des usages nocifs, accueil et suivi des **familles**, secteur **médico-social** = VRAI ; « que les usagers », « payantes » = FAUX (**gratuites et anonymes**).",
        "uec24-s6": "> **Le prof demande** (2026) Repérage : **toujours**, même si on consulte pour autre chose, et le **refaire chaque année** s'il est négatif = VRAI ; « peu utile chez un mineur », « questionnaires longs », « le repérage pose le diagnostic » = FAUX. Alcool : **1 verre standard = 10 g d'alcool pur**, trouble plus fréquent chez l'**homme** = VRAI ; « 1 unité = 10 cL » = FAUX (25 cL de bière, 10 cL de vin ou 3 cL d'alcool fort contiennent chacun 10 g) ; « plus facile à soigner qu'une drogue illicite », « arrêt obligatoire en 6 mois » = FAUX. Cannabis : **THC** principal, plus le rapport **THC/CBD** est élevé plus il est fort, **réduire** peut être un objectif, **irritabilité et perte d'appétit** au sevrage = VRAI ; « mêmes effets chez tout le monde » = FAUX.",
    },
}

LETTERS = "ABCDE"


def build_questions(ue):
    out = []
    for i, (sheet, question, props, expl, diff) in enumerate(DATA[ue], start=1):
        assert len(props) == 5, (ue, i)
        out.append({
            "id": f"{ue.replace('-', '')}-m26-q{i:02d}",
            "sheetId": sheet,
            "source": "Annale 2025-2026 (quiz Moodle, corrigé officiel)",
            "isAnnale": True,
            "question": question,
            "options": [p for p, _ in props],
            "correctIndices": [j for j, (_, ok) in enumerate(props) if ok],
            "explanation": expl,
            "difficulty": diff,
            "annaleYear": YEAR,
            "annaleNum": i,
        })
    return out


def update_json(ue):
    path = UE_DIR / f"{ue}.json"
    data = json.loads(path.read_text())
    sheet_ids = {s["id"] for s in data["sheets"]}
    fiche = (FICHE_DIR / f"{ue}.md").read_text()
    new = build_questions(ue)
    for q in new:
        assert q["sheetId"] in sheet_ids or f"{{#{q['sheetId']}}}" in fiche, (ue, q["sheetId"])
    data["questions"] = [q for q in data["questions"] if "-m26-" not in q["id"]] + new
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2))
    return len(new)


def update_fiche(ue):
    path = FICHE_DIR / f"{ue}.md"
    lines = path.read_text().split("\n")
    added = 0
    for sheet, callout in CALLOUTS[ue].items():
        if callout in lines:
            continue
        start = next(i for i, l in enumerate(lines) if l.startswith("## ") and l.rstrip().endswith(f"{{#{sheet}}}"))
        end = next((i for i in range(start + 1, len(lines)) if lines[i].startswith("## ")), len(lines))
        while end > start and lines[end - 1].strip() == "":
            end -= 1
        lines[end:end] = ["", callout]
        added += 1
    path.write_text("\n".join(lines))
    return added


if __name__ == "__main__":
    for ue in DATA:
        n = update_json(ue)
        c = update_fiche(ue)
        print(f"{ue}: {n} QCM d'annale 2025-2026, {c} encadré(s) ajouté(s)")
