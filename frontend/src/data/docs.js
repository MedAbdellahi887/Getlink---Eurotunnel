// Bibliothèque de documentaires. Contenu factuel rédigé pour ce projet, bilingue.
// Pour ajouter un document : ajouter un objet ci-dessous (ou passer `draft: false` sur celui du projet principal).
// `scene` référence une illustration SVG de games/scenes.js (aucune image externe → 100 % hors ligne).

export const DOCS = [
  {
    id: 'tunnel-history',
    scene: 'tunnel',
    minutes: 4,
    title: { fr: 'Le tunnel sous la Manche : histoire d’un vieux rêve', en: 'The Channel Tunnel: the story of an old dream' },
    intro: {
      fr: 'Relier la France et l’Angleterre sous la mer : l’idée a traversé deux siècles avant de devenir réalité en 1994.',
      en: 'Linking France and England beneath the sea: the idea took two centuries to become reality in 1994.',
    },
    sections: [
      {
        id: 'origins', date: '1802',
        title: { fr: 'Les premières idées', en: 'The first ideas' },
        paras: {
          fr: ['En 1802, l’ingénieur Albert Mathieu-Favier présente à Napoléon Bonaparte un projet de tunnel sous la Manche. L’idée reste sans suite, mais elle ne disparaît plus.', 'Au XIXe siècle, plusieurs projets voient le jour. Vers 1880-1882, des travaux de forage commencent des deux côtés, avant d’être arrêtés, notamment par crainte d’une invasion côté britannique.'],
          en: ['In 1802, engineer Albert Mathieu-Favier put a Channel tunnel proposal to Napoleon Bonaparte. Nothing came of it, but the idea never went away.', 'Several projects followed in the 19th century. Around 1880-1882, boring began on both sides before being halted, partly because of invasion fears in Britain.'],
        },
        figure: { scene: 'cliffs', caption: { fr: 'Les falaises de Douvres, face à la côte française (illustration).', en: 'The White Cliffs of Dover, facing the French coast (illustration).' } },
      },
      {
        id: 'treaty', date: '1986',
        title: { fr: 'Le traité de Cantorbéry', en: 'The Treaty of Canterbury' },
        paras: {
          fr: ['En 1986, la France et le Royaume-Uni signent le traité de Cantorbéry, qui autorise la construction d’une liaison fixe sous la Manche, financée par des capitaux privés.', 'Les travaux démarrent à la fin des années 1980, des deux côtés du détroit à la fois.'],
          en: ['In 1986, France and the United Kingdom signed the Treaty of Canterbury, authorising a privately financed fixed link under the Channel.', 'Work began in the late 1980s, from both sides of the strait at once.'],
        },
      },
      {
        id: 'opening', date: '1994',
        title: { fr: 'L’inauguration', en: 'The opening' },
        paras: {
          fr: ['Le 6 mai 1994, la reine Élisabeth II et le président François Mitterrand inaugurent officiellement le tunnel à Calais.', 'Les services de navettes et de trains à grande vitesse commencent ensuite à relier les deux pays.'],
          en: ['On 6 May 1994, Queen Elizabeth II and President François Mitterrand officially opened the tunnel at Calais.', 'Shuttle and high-speed train services then began linking the two countries.'],
        },
      },
    ],
    conclusion: {
      fr: 'Ce que Napoléon n’avait pas réalisé, deux nations l’ont accompli ensemble : une traversée de quelques dizaines de minutes là où il fallait des heures.',
      en: 'What Napoleon never achieved, two nations accomplished together: a crossing of a few dozen minutes where it once took hours.',
    },
    sources: ['Eurotunnel / Getlink — informations publiques', 'Traité de Cantorbéry (1986)'],
  },
  {
    id: 'tunnel-engineering',
    scene: 'tunnel',
    minutes: 3,
    title: { fr: 'Construction et ingénierie du tunnel', en: 'Building the tunnel: engineering' },
    intro: {
      fr: 'Un chantier colossal, mené sous la mer, dans une couche de roche choisie avec soin.',
      en: 'A colossal project carried out beneath the sea, in a carefully chosen layer of rock.',
    },
    sections: [
      {
        id: 'layout',
        title: { fr: 'Trois tunnels en un', en: 'Three tunnels in one' },
        paras: {
          fr: ['L’ouvrage comprend deux tunnels ferroviaires, un dans chaque sens, et un tunnel de service situé entre les deux, utilisé pour la maintenance et la sécurité.', 'Le tout mesure environ 50 km, dont près de 38 km sous la mer. Des galeries de liaison relient régulièrement les tunnels entre eux.'],
          en: ['The structure has two rail tunnels, one for each direction, and a service tunnel between them used for maintenance and safety.', 'In total it is about 50 km long, with nearly 38 km under the sea. Cross passages regularly connect the tunnels.'],
        },
      },
      {
        id: 'boring',
        title: { fr: 'Les tunneliers', en: 'Tunnel boring machines' },
        paras: {
          fr: ['Le creusement a été réalisé par des tunneliers, de gigantesques machines qui découpent la roche et posent le revêtement au fur et à mesure.', 'Les équipes françaises et britanniques ont progressé l’une vers l’autre, puis se sont rejointes sous la Manche.'],
          en: ['Digging was done by tunnel boring machines, giant machines that cut the rock and install the lining as they advance.', 'French and British teams worked towards each other and finally met beneath the Channel.'],
        },
      },
    ],
    conclusion: {
      fr: 'Précision, coordination et coopération internationale : l’ingénierie du tunnel reste un modèle pour les grands projets d’infrastructure.',
      en: 'Precision, coordination and international cooperation: the tunnel’s engineering remains a model for major infrastructure projects.',
    },
    sources: ['Eurotunnel / Getlink — informations publiques'],
  },
  {
    id: 'shuttle',
    scene: 'shuttle',
    minutes: 3,
    title: { fr: 'Les navettes Eurotunnel : comment ça marche ?', en: 'Eurotunnel shuttles: how do they work?' },
    intro: {
      fr: 'Embarquer en voiture, traverser la Manche en une trentaine de minutes, repartir au volant : le principe des navettes.',
      en: 'Drive on board, cross the Channel in about half an hour, drive off again: the shuttle principle.',
    },
    sections: [
      {
        id: 'boarding',
        title: { fr: 'Embarquement', en: 'Boarding' },
        paras: {
          fr: ['Les voitures, les autocars et les camions entrent directement dans la navette depuis le terminal. Les trajets relient la région de Calais à celle de Folkestone.', 'Les contrôles aux frontières sont effectués dans les terminaux avant l’embarquement (« contrôles juxtaposés »).'],
          en: ['Cars, coaches and lorries drive straight on to the shuttle from the terminal. Services link the Calais area to the Folkestone area.', 'Border checks are carried out in the terminals before boarding (“juxtaposed controls”).'],
        },
        note: {
          fr: 'Dans « Mission sous la Manche », le contrôle britannique à mi-parcours est une mise en scène ludique de l’application, pas le déroulement réel.',
          en: 'In “Mission Under the Channel”, the British check mid-crossing is a playful staging by the app, not how it works in reality.',
        },
      },
      {
        id: 'crossing',
        title: { fr: 'La traversée', en: 'The crossing' },
        paras: {
          fr: ['La traversée dure environ 35 minutes de terminal à terminal. Les passagers peuvent rester dans leur véhicule ou se dégourdir dans la navette selon le type de wagon.'],
          en: ['The crossing takes about 35 minutes from terminal to terminal. Passengers can stay in their vehicle or stretch their legs in the shuttle, depending on the carriage type.'],
        },
      },
    ],
    conclusion: { fr: 'Simple, rapide et régulier : la navette a changé la manière de traverser la Manche.', en: 'Simple, fast and regular: the shuttle has changed the way people cross the Channel.' },
    sources: ['Eurotunnel Le Shuttle — informations publiques'],
  },
  {
    id: 'relations',
    scene: 'bigben',
    minutes: 4,
    title: { fr: 'France et Royaume-Uni : mille ans de relations', en: 'France and the UK: a thousand years of relations' },
    intro: { fr: 'Rivales, alliées, voisines : un fil d’histoire commune, de 1066 à nos jours.', en: 'Rivals, allies, neighbours: a thread of shared history from 1066 to today.' },
    sections: [
      {
        id: 'norman', date: '1066',
        title: { fr: 'La conquête normande', en: 'The Norman Conquest' },
        paras: {
          fr: ['En 1066, Guillaume, duc de Normandie, bat le roi Harold à Hastings et devient roi d’Angleterre. Le français normand s’impose à la cour et laisse des milliers de mots dans l’anglais.'],
          en: ['In 1066, William, Duke of Normandy, defeated King Harold at Hastings and became King of England. Norman French became the language of the court and left thousands of words in English.'],
        },
      },
      {
        id: 'wars', date: '1337–1453',
        title: { fr: 'De la guerre de Cent Ans à Waterloo', en: 'From the Hundred Years’ War to Waterloo' },
        paras: {
          fr: ['La guerre de Cent Ans, en réalité 116 ans, oppose les royaumes de France et d’Angleterre. Plus tard, les guerres de la Révolution et de l’Empire s’achèvent à Waterloo en 1815.'],
          en: ['The Hundred Years’ War, actually 116 years, pitted the kingdoms of France and England against each other. Later, the Revolutionary and Napoleonic wars ended at Waterloo in 1815.'],
        },
      },
      {
        id: 'entente', date: '1904',
        title: { fr: 'L’Entente cordiale et les guerres mondiales', en: 'The Entente Cordiale and the world wars' },
        paras: {
          fr: ['En 1904, l’Entente cordiale rapproche les deux pays. Ils combattent côte à côte pendant les deux guerres mondiales. En 1940, de Gaulle lance son appel depuis Londres.'],
          en: ['In 1904, the Entente Cordiale brought the two countries closer. They fought side by side in both world wars. In 1940, de Gaulle made his appeal from London.'],
        },
      },
    ],
    conclusion: { fr: 'Le tunnel de 1994 est le symbole matériel d’un rapprochement construit sur des siècles.', en: 'The 1994 tunnel is the physical symbol of a rapprochement built over centuries.' },
    sources: ['Manuels et ouvrages d’histoire générale'],
  },
  {
    id: 'transport',
    scene: 'eiffel',
    minutes: 3,
    title: { fr: 'Innovations et grandes réalisations des transports', en: 'Transport innovations and great achievements' },
    intro: { fr: 'De la locomotive à la grande vitesse : quelques jalons qui ont rapproché les peuples.', en: 'From the locomotive to high speed: a few milestones that brought peoples closer.' },
    sections: [
      {
        id: 'milestones',
        title: { fr: 'Quelques jalons', en: 'A few milestones' },
        paras: {
          fr: ['1829 : la locomotive Rocket de Stephenson. 1909 : Louis Blériot traverse la Manche en avion. 1981 : mise en service du TGV. 1994 : ouverture du tunnel sous la Manche.', 'Chaque étape a réduit les distances et facilité les échanges entre les pays.'],
          en: ['1829: Stephenson’s Rocket locomotive. 1909: Louis Blériot flew across the Channel. 1981: the TGV entered service. 1994: the Channel Tunnel opened.', 'Each step shortened distances and eased exchanges between countries.'],
        },
      },
    ],
    conclusion: { fr: 'L’innovation en matière de transports est souvent le fruit de coopérations entre pays voisins.', en: 'Transport innovation is often the result of cooperation between neighbouring countries.' },
    sources: ['Ouvrages d’histoire des techniques'],
  },
  {
    // Document réservé au contenu du projet principal de l'équipe (Nuit de l'Info). Non publié tant que
    // le contenu n'a pas été fourni : on n'invente rien. Passer draft à false une fois le texte renseigné.
    id: 'main-project',
    draft: true,
    scene: 'tunnel',
    minutes: 0,
    title: { fr: 'Notre projet principal', en: 'Our main project' },
    intro: { fr: '', en: '' },
    sections: [],
    conclusion: { fr: '', en: '' },
    sources: [],
  },
];

export const publishedDocs = () => DOCS.filter((d) => !d.draft);
