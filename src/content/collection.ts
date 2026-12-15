import type { Localized, Region } from '../game/story';

export interface CollectionLine extends Localized {
  speaker: string;
}

interface CollectionEpisode {
  id: string;
  proverb: string;
  region: Region;
  target: string;
  lines: CollectionLine[];
  prerequisite?: string;
}

export type CollectionSource =
  | CollectionEpisode & { kind: 'observe'; requires?: never; resolved?: never }
  | CollectionEpisode & { kind: 'exchange'; requires: string; resolved: Localized };

export const starterIds = ['escribano', 'manana', 'tiempos'] as const;

const say = (speaker: string, es: string, en: string): CollectionLine => ({ speaker, es, en });

function observe(region: Region, place: string, id: string, proverb: string, ...lines: CollectionLine[]): CollectionSource {
  return { id, proverb, region, target: region + '-' + place, kind: 'observe', lines };
}

function exchange(
  region: Region, place: string, id: string, proverb: string, requires: string, line: CollectionLine,
  es: string, en: string,
): CollectionSource {
  return { id, proverb, region, target: region + '-' + place, kind: 'exchange', requires, lines: [line], resolved: { es, en } };
}

export const collection: readonly CollectionSource[] = [
  // Pueblo del Alba
  observe('alba', 'observe', 'ink-seal', 'escribano',
    say('Nico', 'Llevo quince años haciendo los permisos del ayuntamiento. Acabo de sellar el del alcalde con el sello del panadero. Parece una hogaza oficial.',
      'I’ve done the town permits for fifteen years. I just stamped the mayor’s with the baker’s seal. It looks like an official loaf.'),
    say('Candelaria', 'El mejor escribano echa un borrón. Dale la vuelta, anda. El pan también tiene dos caras.',
      'Even the best scribe makes an ink blot. Turn it over. Even bread has two sides.')),
  observe('alba', 'rival', 'crooked-sign', 'manana',
    say('Clara', 'Ya he clavado tres letras al revés. Si inclino un poco la cabeza, el cartel casi dice lo que tiene que decir.',
      'I’ve nailed three letters on backward. If I tilt my head, the sign almost says what it’s supposed to.'),
    say('Luz', 'Mañana será otro día. Deja el martillo. Hoy hemos escrito suficiente como para que la madera aprenda a leer.',
      'Tomorrow is another day. Put down the hammer. We’ve written enough today to teach the wood to read.')),
  observe('alba', 'inn', 'stone-schedule', 'tiempos',
    say('Luz', 'Mi abuela dejaba una piedra en esta mesa para apartar su turno del horno. Hoy he contado once piedras. Dos son pisapapeles.',
      'My grandmother left a stone on this table to reserve an oven slot. Today I counted eleven stones. Two are paperweights.'),
    say('Teresa', 'Los tiempos cambian. Voy por un lápiz. A tu abuela le habría gustado dejar por escrito que siempre iba la primera.',
      'Times change. I’ll get a pencil. Your grandmother would have liked written proof that she was always first.')),
  exchange('alba', 'shop', 'oven-list', 'gallo', 'tiempos',
    say('Nicolás', 'Antes bastaban tres piedras para repartir los turnos del horno. Ahora hay veinte familias y las piedras pasan de mano en mano. ¿De veras tengo que cambiar lo que hacía mi padre?',
      'Three stones used to be enough to schedule the oven. Now there are twenty households and the stones keep changing hands. Do I really have to change my father’s system?'),
    'Pondré una lista a la entrada. De todas formas, en mi taller pongo yo las reglas. Cada gallo canta en su muladar, decía mi padre.',
    'I’ll put a list by the door. I still make the rules in my own shop, though. Each rooster crows on its own dung heap, my father used to say.'),
  exchange('alba', 'social', 'two-tables', 'llueve', 'gallo',
    say('Clara', 'En el patio de mi casa he puesto la mesa donde quiero. Un huésped ha movido hasta el banco que cubre el pozo. ¿Quién tiene derecho a decidir aquí?',
      'I set the table where I wanted it in my own courtyard. A guest has moved everything, even the bench over the well. Who gets to decide here?'),
    'Ya le pediré que devuelva el banco. En la plaza será otra cosa: unos querrán sol y otros sombra. Nunca llueve a gusto de todos.',
    'I’ll ask him to put the bench back. The public square is different: some want sun and some want shade. You can’t please everyone.'),

  // Mercado Dorado
  observe('mercado', 'observe', 'bad-coffee', 'avaricia',
    say('Tomás', 'Pensé que echando café barato en las bolsas buenas ganaría el doble. Hoy me han devuelto hasta la bolsa que le regalé a mi hermano.',
      'I thought filling the good bags with cheap coffee would double my profit. Today I even got back the bag I gave my brother.'),
    say('Irene', 'La avaricia rompe el saco. Quita ese cartel de «primera calidad». Te ayudo a pesar lo que sí puedas vender.',
      'Greed bursts the sack. Take down that “finest quality” sign. I’ll help you weigh what you can actually sell.')),
  observe('mercado', 'rival', 'fair-reports', 'feria',
    say('Amalia', 'Según mi vecino, nunca hubo una feria mejor. Según quien se torció el tobillo en su puesto, es el peor día del año.',
      'My neighbor says there’s never been a better fair. The person who twisted an ankle at his stall says it’s the worst day of the year.'),
    say('Luz', 'Cada uno habla de la feria como le va en ella. A mí me fue de maravilla hasta que me di cuenta de que el tobillo era el mío.',
      'People judge the fair by how it went for them. I thought it was going wonderfully until I realized it was my ankle.')),
  exchange('mercado', 'shop', 'needle-markup', 'buhonero', 'avaricia',
    say('Marisol', 'Podía cobrar tres monedas por cada caja de agujas. Subí a doce convencida de que sacaría más. Se han marchado todos y ni siquiera recuperé lo que gasté.',
      'I could have sold each box of needles for three coins. I raised it to twelve, sure I’d make more. Everyone left, and I didn’t even earn back what I spent.'),
    'Volveré a las tres monedas. Y diré que mis agujas son las mejores, claro. Cada buhonero alaba sus agujas. Tú puedes pedir que te las dejen probar.',
    'I’ll go back to three coins. And I’ll say my needles are the best, of course. Every peddler praises their needles. You can ask to try them.'),
  exchange('mercado', 'inn', 'last-bed', 'comido', 'feria',
    say('Elvira', 'Una viajera me dice que la feria fue espléndida y otra jura que no vuelve. A la primera le compraron hasta el mantel. A la segunda no le quedaba cambio.',
      'One traveler tells me the fair was splendid and another swears she’ll never come back. The first sold everything down to her tablecloth. The second ran out of change.'),
    'Razón tendrán las dos. Me queda una cama y su dueño me ofrece pagar ahora. El otro huésped promete más si vuelve. Lo comido es lo seguro. Le doy la llave al primero.',
    'They both have a point. I have one bed, and its first taker offers to pay now. The other promises more if he comes back. A bird in the hand is worth two in the bush. I’ll give the first guest the key.'),
  exchange('mercado', 'resident', 'mill-deposit', 'harina', 'comido',
    say('Tomás', 'Tengo una paga en la mano y una promesa del doble para mañana. El molino solo me guarda un saco de harina hasta el mediodía de hoy.',
      'I have payment in hand and a promise of double tomorrow. The mill will only hold a sack of flour for me until noon today.'),
    'Pagaré el saco. Viene con salvado y me toca tamizarlo, pero al menos podré abrir el puesto. No hay harina sin salvado.',
    'I’ll pay for the sack. It comes with bran, so I’ll have to sift it, but at least I can open the stall. Good things come with drawbacks.'),
  exchange('mercado', 'social', 'stall-shade', 'contento', 'harina',
    say('Amalia', 'El nuevo molino nos da el doble de harina. También nos deja el doble de cubos que lavar. Los del gremio dicen que una mejora de verdad no traería ninguna molestia.',
      'The new mill gives us twice the flour. It leaves twice the buckets to wash, too. The guild says a real improvement wouldn’t bring any inconveniences.'),
    'Pondré un turno de limpieza. A los mismos que el año pasado pedían un puesto al sol ahora les molesta la luz. Nadie está contento con su suerte.',
    'I’ll set up a cleaning rota. The same people who asked for a stall in the sun last year now complain about the light. No one is happy with their lot.'),

  // Bosque de los Sabios
  observe('bosque', 'observe', 'leaf-map', 'arboles',
    say('Jacinta', 'He dibujado ciento cuarenta hojas distintas en el mapa. ¿Puedes señalarme dónde estamos? Creo que era cerca de una hoja.',
      'I’ve drawn a hundred and forty different leaves on the map. Can you point out where we are? I think it was near a leaf.'),
    say('Omar', 'Los árboles no dejan ver el bosque. Dibujemos solo el río y los cruces. Las ciento cuarenta hojas pueden ir en otro pliego.',
      'You can’t see the forest for the trees. Let’s draw just the river and the junctions. The hundred and forty leaves can go on a separate sheet.')),
  observe('bosque', 'rival', 'saffron-watch', 'madrugar',
    say('Luz', 'Me levanté antes que la panadera para ver abrirse el azafrán. A estas horas ya podría haber visto tres amaneceres. ¿Por qué siguen cerradas las flores?',
      'I got up before the baker to watch the saffron open. By now I could have watched three sunrises. Why are the flowers still closed?'),
    say('Elías', 'No por mucho madrugar, amanece más temprano. Siéntate. Tampoco se abre el azafrán a fuerza de pisar de un lado a otro.',
      'However early you rise, dawn comes no sooner. Sit down. Pacing back and forth won’t get the saffron to open either.')),
  exchange('bosque', 'shop', 'tiny-labels', 'boca', 'arboles',
    say('Lina', 'He revisado el tamaño de las letras en doscientas etiquetas. Ahora llegan las cajas y alguien pregunta si fijé una fecha de entrega. Ni siquiera la apunté.',
      'I checked the lettering size on two hundred labels. Now the crates are arriving and someone asks whether I set a delivery date. I didn’t even write it down.'),
    'Salvaré el pedido antes de pensar en las etiquetas. Mi ayudante culpa al cartero; yo casi repetí ese rumor. En boca cerrada no entran moscas.',
    'I’ll save the order before worrying about the labels. My assistant blames the courier; I almost repeated that rumor. Flies don’t enter a closed mouth.'),
  exchange('bosque', 'inn', 'unconfirmed-lantern', 'palabra', 'boca',
    say('Pascual', 'Vi un destello en el pinar y estoy a punto de decir que han vuelto los ladrones. La última vez era Omar con una sartén. Si me guardo el rumor hasta comprobarlo, nadie sale señalado por error.',
      'I saw a flash in the pines and I’m about to say the thieves are back. Last time it was Omar with a frying pan. If I keep it to myself until I check, nobody gets blamed by mistake.'),
    'Iré a mirar primero. También estoy a punto de llamarle torpe por lo de la sartén, y eso tampoco le va a servir. La mejor palabra siempre es la que queda por decir.',
    'I’ll look first. I’m also about to call him clumsy over the frying pan, and that won’t help him either. The best word is the one still left unsaid.'),
  exchange('bosque', 'social', 'chipped-cup', 'verdades', 'palabra',
    say('Elías', 'Mi aprendiz me ha pegado la taza que rompió y espera que yo la pruebe. Tengo preparado un comentario cruel. El arreglo ya está hecho. ¿Qué ganaría diciéndoselo?',
      'My apprentice glued the cup they broke and is waiting for me to try it. I’ve got a cruel remark ready. The repair is done. What would I gain by saying it?'),
    'Me lo guardaré y le daré las gracias. Lo de que necesitó ayuda para leer la nota es verdad, pero tampoco le toca saberlo a todo el refugio. No todas las verdades son para dichas.',
    'I’ll keep it to myself and thank them. It’s true they needed help reading the note, but the whole refuge doesn’t need to hear that either. Not every truth is fit to be told.'),

  // Puerto Esperanza
  observe('puerto', 'observe', 'mended-sail', 'diligencia',
    say('Marisol', 'El viento nos ha dado una sola mañana de salida. Qué suerte que la única vela lista sea la tuya.',
      'The wind has given us one morning to leave. How lucky that yours is the only sail ready.'),
    say('Aitana', 'La diligencia es la madre de la buena ventura. Cósela un rato cada noche y hasta el viento parecerá que te hace favores.',
      'Diligence is the mother of good fortune. Mend it a little each night and even the wind will seem to do you favors.')),
  observe('puerto', 'rival', 'buoy-post', 'suerte',
    say('Luz', '¡La boya lleva las invitaciones a la otra orilla! Ay, escribí que la fiesta era un martes. ¿Tú crees que aún puedo alcanzarla?',
      'The buoy is carrying the invitations to the far shore! Oh, I wrote that the party was on a Tuesday. Do you think I can still reach it?'),
    say('Bruno', 'La suerte está echada. Ya dobló el espigón. Apúntalo bien para la próxima. Este año celebraremos la fiesta un martes.',
      'The die is cast. It’s already past the breakwater. Write it out correctly next time. This year the party will be on Tuesday.')),
  exchange('puerto', 'shop', 'last-ferry', 'roma', 'suerte',
    say('Yago', 'He soltado el transbordador con las cajas. La corriente ya lo puso mar adentro y no hay vuelta posible. Me pregunto si debí esperar al encargado del faro.',
      'I let the ferry go with the crates. The current has taken it out and there’s no way back. I wonder if I should have waited for the lighthouse keeper.'),
    'Tienes razón, ya salió. La caja que quedó puede llegar en barca o por la senda alta, y las dos acaban en el faro. Todos los caminos conducen a Roma.',
    'You’re right, it’s already gone. The remaining crate can go by skiff or the high trail, and both end up at the lighthouse. All roads lead to Rome.'),
  exchange('puerto', 'inn', 'dry-rope', 'oregano', 'diligencia',
    say('Rosa', 'Todo el puerto dice que tuve suerte al tener cuerdas secas al abrir la regata. No me vieron darles la vuelta bajo techo todas las noches de lluvia.',
      'The whole harbor says I was lucky to have dry ropes when the regatta opened. They didn’t see me turn them over under cover every rainy night.'),
    'La próxima vez les invito a hacerlo conmigo. Desde la terraza parece que vivir en el puerto es una fiesta continua. No todo el monte es orégano.',
    'Next time I’ll invite them to help. From the terrace, life in the harbor looks like one long party. It’s not all sunshine and roses.'),
  exchange('puerto', 'social', 'salt-crates', 'martes', 'oregano',
    say('Bruno', 'Le prometí a mi hijo un verano de maravilla en el muelle. Lleva dos semanas descargando sal a oscuras. Su cara de fiesta ya desapareció.',
      'I promised my son a wonderful summer on the pier. He’s spent two weeks unloading salt in the dark. His holiday smile is gone.'),
    'Le enseñaré a llevar la barca de día, cuando tengamos tregua. Cada martes tiene su domingo. Y el suyo puede empezar con una tarde entera sin ver una caja.',
    'I’ll teach him to steer in daylight when we get a break. Every Tuesday has its Sunday. His can start with an entire afternoon without a crate in sight.'),

  // Valle de la Amistad
  observe('valle', 'observe', 'spare-plate', 'comen',
    say('Celia', 'La mesa es para mi hijo y para mí. Mi hermana lleva un año sin hablarme y acaba de llegar empapada. ¿De verdad podemos darle un plato?',
      'The table’s set for my son and me. My sister hasn’t spoken to me in a year and she’s just arrived soaked. Can we really give her a plate?'),
    say('Óscar', 'Donde comen dos, comen tres. Yo puedo buscar la silla. Deja que sea ella quien decida dónde ponerla.',
      'Where two can eat, three can eat. I’ll fetch the chair. Let her decide where to put it.')),
  observe('valle', 'rival', 'choir-company', 'compania',
    say('Luz', 'No conocía a Elvira, pero siempre la veo con la comparsa que ensaya para alegrar la residencia. Cuando buscamos ayuda para la fiesta me acordé de ella.',
      'I didn’t know Elvira, but I always see her with the band that rehearses for the care home. When we needed help with the festival, I thought of her.'),
    say('Rocío', 'Dime con quien andas y te diré quién eres. Si la encuentras en medio de esa gente, ya tienes una pista sobre lo que le importa.',
      'You’re known by the company you keep. If you find her among those people, you already have a clue about what matters to her.')),
  exchange('valle', 'inn', 'guest-broth', 'sangre', 'comen',
    say('Abel', 'Preparé dos platos de caldo. Acabo de encontrar a mi hermano en el camino, tiritando. Con una jarra de agua y otro cuenco podría invitarnos a los tres.',
      'I made two bowls of broth. I just found my brother shivering out on the road. With a jug of water and another bowl, I could feed all three of us.'),
    'Voy por el cuenco. Me sorprende, porque llevábamos meses sin hablarnos y aun así salí corriendo al verlo. La sangre sin fuego hierve.',
    'I’ll get the bowl. It surprises me: we hadn’t spoken for months, and I still ran to him when I saw him. Blood boils without fire.'),
  exchange('valle', 'social', 'wedding-benches', 'amor-iguala', 'sangre',
    say('Rocío', 'Discutí con mi prima hace meses. Cuando se hizo daño, salí de casa con las botas en la mano antes de saber siquiera si quería verme. ¿Por qué me importó tanto?',
      'My cousin and I argued months ago. When she got hurt, I left the house carrying my boots before I even knew if she wanted to see me. Why did it matter to me so much?'),
    'Claro. Hay afectos que resisten la distancia y también las diferencias. En su boda, la familia del palacio y la del campo acabaron juntas. El amor todo lo iguala.',
    'Of course. Affection can survive distance and differences. At her wedding, the family from the palace and the family from the farm sat together. Love conquers all.'),
  exchange('valle', 'shop', 'two-wedding-coats', 'amor-ciego', 'amor-iguala',
    say('Gabriela', 'Mi padre dice que una dueña de tierras no debería casarse con un carpintero. Los he visto cuidar uno del otro durante años. Su rango me parece lo de menos.',
      'My father says a landowner shouldn’t marry a carpenter. I’ve watched them care for each other for years. Their social rank seems awfully beside the point.'),
    'Les coseré dos chaquetas iguales. Eso sí, ella dice que él canta de maravilla. Yo le he oído. El amor es ciego, y en esta casa también un poquito sordo.',
    'I’ll sew them matching coats. Mind you, she says he sings beautifully. I’ve heard him. Love is blind, and in this house a little deaf too.'),
  exchange('valle', 'resident', 'choir-letter', 'celos', 'compania',
    say('Celia', 'Dicen que la nueva violinista solo toca por el dinero. En cambio, siempre se queda a ensayar con los músicos que regalan su tiempo. A veces sabes quién es alguien mirando con quién anda.',
      'They say the new violinist is only in it for money. But she always stays to rehearse with the musicians who give their time for free. Sometimes what you know about someone comes from the people they spend time with.'),
    'Le daré las gracias por quedarse. Otra vez iba a echarle la culpa de que mi amigo se olvidara de mí. Ya vi la carta: ni siquiera le había llegado mi invitación. Los celos son malos consejeros.',
    'I’ll thank her for staying. I nearly blamed her for my friend forgetting me again. Then I saw the letter: my invitation hadn’t even reached him. Jealousy gives bad advice.'),

  // Sierra del Destino
  observe('sierra', 'observe', 'bridge-stone', 'fe',
    say('Martín', 'Has dejado una piedra delante del puente todos los días del mes. ¿Sabes que para tapar el hueco nos hacen falta cientos?',
      'You’ve left one stone in front of the bridge every day this month. You know it’ll take hundreds to fill the gap?'),
    say('Petra', 'La fe mueve montañas. Hoy me han visto empezar y han traído dos carretas. Deja tu piedra junto a las mías.',
      'Faith moves mountains. They saw me get started today and brought two whole carts. Leave your stone by mine.')),
  observe('sierra', 'rival', 'broken-boot', 'desgracias',
    say('Luz', 'Se me rompió la bota, perdí la merienda y empezó a nevar justo cuando salí a buscarla.',
      'My boot split, I lost my lunch, and it started snowing just as I went out to look for it.'),
    say('Nerea', 'Las desgracias nunca vienen solas. Entra, que hoy todavía no se nos ha estropeado la sopa.',
      'When it rains, it pours. Come inside. Nothing’s happened to the soup yet today.')),
  exchange('sierra', 'resident', 'bad-morning', 'mal', 'desgracias',
    say('Martín', 'Esta mañana se soltó una teja, se estropeó el carro y se rajó el cántaro del almuerzo. Tres cosas que nada tienen que ver y todas juntas.',
      'A roof tile came loose, the cart broke down, and our lunch jug cracked this morning. Three completely unrelated things, all at once.'),
    'Y hay otra clase de racha. El agua de la acequia se llevó el camino, y ahora el carro de las piedras no puede llegar a repararla. Un mal llama a otro.',
    'And there’s another kind of streak. Water from the ditch washed away the road, and now the cart with the stones can’t get there to repair it. One trouble calls up another.'),
  exchange('sierra', 'shop', 'lost-crossing', 'rosas', 'mal',
    say('Ismael', 'La humedad hinchó la puerta. Como no cerraba bien, entró viento y rompió el cristal. Lo segundo no habría pasado sin lo primero.',
      'Damp made the door swell. It wouldn’t shut, so the wind got in and broke the glass. The second thing wouldn’t have happened without the first.'),
    'Arreglaré el tejado antes de cambiar la luna. Creía que tener un taller propio sería todo gusto. La vida no es un camino de rosas, pero ahora al menos sé cortar vidrio.',
    'I’ll fix the roof before replacing the pane. I thought having my own workshop would be pure pleasure. Life isn’t a bed of roses, but at least now I know how to cut glass.'),
  exchange('sierra', 'inn', 'shelter-plan', 'tiempo', 'fe',
    say('Aurora', 'Todos decían que este refugio era imposible. Seguí creyendo en él y dibujé los planos otras tres veces. Ahora hasta los que se reían vienen a clavar el tejado.',
      'Everyone said this shelter was impossible. I kept believing in it and sketched the plans three more times. Even the people who laughed are coming to nail the roof down now.'),
    'Voy a dejarles una jarra. La primera vez que escuché a alguien cantar aquí lloré por mi madre. Hoy pude acabar su canción. El tiempo todo lo cura.',
    'I’ll leave them a jug. The first time I heard anyone sing here I cried for my mother. Today I could finish her song. Time heals all wounds.'),

  // Ciudad de las Máscaras
  observe('mascaras', 'observe', 'bright-eyes', 'cara',
    say('Violeta', 'La actriz asegura que el papel le da igual. Lleva media hora intentando que no se le vea la sonrisa cada vez que mira el reparto.',
      'The actor says she doesn’t care about the part. She’s been trying not to smile at the cast list for half an hour.'),
    say('Damián', 'La cara es el espejo del alma. Podríamos regalarle una máscara para disimular. Tampoco serviría de mucho: le brillan los ojos.',
      'The face is a mirror of the soul. We could give her a mask to hide it. I doubt it would help: her eyes are shining.')),
  observe('mascaras', 'rival', 'cancelled-noses', 'burlas',
    say('Luz', 'Puse un cartel que decía que se cancelaba el concurso de narices. Era por hacer gracia. Se ha ido medio público con las narices puestas.',
      'I put up a sign saying the nose contest was canceled. It was a joke. Half the crowd have gone home wearing their noses.'),
    say('Salvador', 'Las burlas se vuelven veras. Anda, repica el gong. De paso, anuncia que hay premio para quien vuelva con la nariz más torcida.',
      'Jokes can have real consequences. Go ring the gong. While you’re there, announce a prize for whoever comes back with the crookedest nose.')),
  exchange('mascaras', 'shop', 'concealed-role', 'joroba', 'cara',
    say('Alba', 'La costurera dice que le da igual si ganó el concurso, pero se le levanta una ceja cada vez que alguien nombra al jurado. ¿Qué le delata aunque no diga nada?',
      'The seamstress says she doesn’t care whether she won, but one eyebrow lifts every time anyone mentions the judges. What gives her away without a word?'),
    'Le llevaré la noticia antes de que despegue la otra ceja. Y yo aquí criticando sus prisas, con cuatro de mis propios dobladillos a medio coser. Ningún jorobado ve su joroba.',
    'I’ll take her the news before the other eyebrow takes off. And here I am complaining she rushes, with four hems of my own half-sewn. The pot calling the kettle black.'),
  exchange('mascaras', 'inn', 'scattered-flyers', 'gallina', 'joroba',
    say('Pilar', 'El encargado del desfile me riñe por dejar papeles en la plaza. Detrás de él salen volando cuatro borradores con su propia firma.',
      'The parade manager scolds me for leaving papers in the square. Behind him, four drafts with his own signature are blowing away.'),
    'Le recogeré uno para que vea la firma. También presume de saber cantar la salida y hoy ha olvidado hasta el «buenas tardes». La peor gallina es la que más cacarea.',
    'I’ll pick one up so he can see the signature. He also brags that he can sing the finale, and today he even forgot “good afternoon.” Empty vessels make the most noise.'),
  exchange('mascaras', 'social', 'boastful-mask', 'ladrador', 'gallina',
    say('Salvador', 'La concursante que más ha presumido de sus veinte premios es la única incapaz de enhebrar la aguja. Su vecina hizo el dobladillo sin anunciar ni una sola victoria.',
      'The contestant who bragged loudest about her twenty prizes is the only one who can’t thread a needle. Her neighbor finished the hem without announcing a single victory.'),
    'Daré la primera mesa a la del dobladillo. Su tío amenaza con desalojar el carnaval desde el balcón, pero no ha bajado un peldaño. Perro ladrador, poco mordedor.',
    'I’ll give the first table to the one who finished the hem. Her uncle is threatening to clear out the carnival from his balcony, but hasn’t come down a single step. All bark and no bite.'),

  // Castillo del Refranero
  observe('castillo', 'observe', 'borrowed-key', 'garibay',
    say('Luz', 'Me mandan de la torre al archivo y del archivo a la torre. En un sitio mi nombre no consta y en el otro la llave no encaja.',
      'They send me from the tower to the archives and back to the tower. One place has no record of my name and the key won’t fit in the other.'),
    say('Berta', 'Eso es estar como el alma de Garibay. Quédate en este banco mientras busco quién ha firmado los dos permisos.',
      'That’s being like Garibay’s soul: stuck in limbo. Sit on this bench while I find out who signed both permits.')),
  observe('castillo', 'inn', 'flag-orders', 'gallinero',
    say('Berta', 'La capitana manda izar la bandera y el mayordomo bajarla. Los dos se niegan a ceder. Llevo horas sosteniendo la cuerda a media asta.',
      'The captain orders the flag up and the steward orders it down. Neither will yield. I’ve held the rope halfway up the pole for hours.'),
    say('Irene', 'No cantan dos gallos en un gallinero. Que se pongan de acuerdo antes del mediodía. Las dos órdenes juntas no te dejan ni rascarte.',
      'Two roosters don’t crow in one henhouse. They’d better agree before noon. With two orders at once, you can’t even scratch an itch.')),
  exchange('castillo', 'social', 'double-keys', 'sancho', 'gallinero',
    say('Vera', 'Dos encargados dan órdenes opuestas sobre la misma puerta. Llevan una hora arrebatándose las llaves. No les falta ayuda: sobra gente que quiere mandar.',
      'Two wardens keep giving opposite orders about the same door. They’ve spent an hour snatching the keys from one another. They have plenty of help; too many people want to lead.'),
    'Haré que se turnen. Y si el que pierde me acusa de favorecer al otro, no ganaré nada devolviéndole la pulla. Al buen callar llaman Sancho.',
    'I’ll have them take turns. And if the one who loses accuses me of favoritism, I won’t gain anything by snapping back. Sometimes prudent silence is the best answer.'),
  exchange('castillo', 'inn', 'provoked-warden', 'anos', 'sancho',
    say('Irene', 'El heraldo me llamó cobarde delante de todos. Si le devuelvo el insulto, la discusión empezará de nuevo. Prefiero quedarme callada hasta que se calmen los dos bandos.',
      'The herald called me a coward in front of everyone. If I insult him back, the argument will start again. I’d rather hold my tongue until both sides settle down.'),
    'Le traeré café y seguiré con lo mío. Antes subía la torre de dos en dos. Ahora hago una pausa en cada rellano. Los años no pasan en balde.',
    'I’ll bring him coffee and get on with my day. I used to take the tower two steps at a time. Now I stop at every landing. The years take their toll.'),
  exchange('castillo', 'resident', 'two-posts', 'tortilla', 'garibay',
    say('Luz', 'Ningún despacho me recoge porque mi tarea figura en los dos permisos y no me dan sitio fijo en ninguno. Me quedé en el rellano sin saber a dónde pertenezco.',
      'Neither office will take me in because both permits list my job and neither gives me a place of my own. I’m on the landing without knowing where I belong.'),
    'Ya encontré mi mesa. Para instalarla hay que desmontar un estante de la biblioteca que nadie usa. No se puede hacer tortilla sin romper los huevos. Lo desmontaré con cuidado por si hace falta la madera.',
    'I found my desk. To install it we have to take apart an unused library shelf. You can’t make an omelet without breaking eggs. I’ll take it apart carefully in case anyone needs the wood.'),
  exchange('castillo', 'shop', 'clock-gears', 'churras', 'tortilla',
    say('Félix', 'Para que vuelva a sonar el reloj hay que quitar un engranaje gastado. Lo grabó mi abuelo. No quiero perderlo, pero conservarlo puesto impide que funcione todo lo demás.',
      'To get the clock chiming again I have to take out a worn gear. My grandfather engraved it. I don’t want to lose it, but keeping it in the clock stops everything else from working.'),
    'Lo guardaré en la vitrina. Su valor de recuerdo no es lo mismo que su valor como pieza. No hay que mezclar churras con merinas.',
    'I’ll keep it in the display case. Its value as a keepsake is different from its value as a working part. Don’t mix apples and oranges.'),
];

export interface FinalTrial {
  region: Region;
  answer: string;
  prompt: Localized;
}

export const finalTrials: readonly FinalTrial[] = [
  {
    region: 'alba', answer: 'escribano',
    prompt: {
      es: 'La escribana de Alba, que lleva treinta años haciendo actas sin ayuda, estampó el sello equivocado en una invitación. Quiero un refrán que la consuele por un error puntual en el oficio que domina.',
      en: 'Alba’s scribe, who has drafted deeds alone for thirty years, stamped the wrong seal on one invitation. Give me a saying to comfort her after one mistake in a trade she knows well.',
    },
  },
  {
    region: 'mercado', answer: 'avaricia',
    prompt: {
      es: 'Tomás iba a ganar con el café que ya tenía vendido. Quiso sacar el doble usando café barato, perdió todos los compradores y tuvo que devolver hasta el primer pago. ¿Qué refrán explica cómo su propia codicia le hizo perder lo seguro?',
      en: 'Tomás stood to profit from coffee he had already sold. He tried to double his profit with cheap coffee, lost every buyer, and had to refund even the first payment. What saying explains how his greed cost him his sure gain?',
    },
  },
  {
    region: 'bosque', answer: 'arboles',
    prompt: {
      es: 'Jacinta sabe distinguir ciento cuarenta hojas y las puso todas en el mapa. Aún no ha dibujado el río que sitúa todo el bosque. Busco el refrán que habla de perder de vista el conjunto al fijarse en cada detalle.',
      en: 'Jacinta can tell a hundred and forty leaves apart and put them all on the map. She’s left out the river that gives the forest its bearings. I want the saying for losing sight of the whole while studying every detail.',
    },
  },
  {
    region: 'puerto', answer: 'suerte',
    prompt: {
      es: 'El barco acaba de pasar el espigón. Ya no puede volver, y nadie sabe si la tripulación encontrará el viento que buscaba. ¿Qué se dice justo cuando la decisión ya es irreversible y solo queda esperar el resultado?',
      en: 'The ship has just passed the breakwater. It cannot come back, and nobody knows whether the crew will find the wind they want. What do people say when a decision is irreversible and all that’s left is to await its outcome?',
    },
  },
  {
    region: 'valle', answer: 'comen',
    prompt: {
      es: 'Celia preparó dos raciones de sopa. Aparece el cartero empapado. Con un plato más y un poco de caldo, llega para los tres. ¿Qué refrán le dirías al invitarlo a la mesa?',
      en: 'Celia made two servings of soup. The mail carrier turns up soaked. An extra plate and a little broth will stretch it to three. Which saying would you use to invite him to the table?',
    },
  },
  {
    region: 'sierra', answer: 'mal',
    prompt: {
      es: 'La pérdida del puente no coincidió por azar con el cierre de la cantera. Sin puente, el carro de piedras no pudo llegar y por eso la cantera tuvo que cerrar. ¿Qué refrán dice que un contratiempo provoca el siguiente?',
      en: 'The bridge collapse and the quarry closure didn’t happen to coincide. Without a bridge, the stone cart couldn’t get through, which forced the quarry to close. Which saying describes one setback causing the next?',
    },
  },
  {
    region: 'mascaras', answer: 'joroba',
    prompt: {
      es: 'El director critica que sus actores nunca lleguen a tiempo. Él ha llegado tarde a todos los ensayos esta semana y se cree puntual. Busca el refrán sobre ver en otro el mismo defecto que uno no advierte en sí mismo.',
      en: 'The director complains his actors are never on time. He’s arrived late to every rehearsal this week and thinks he’s punctual. Find the saying about seeing in others exactly the fault you miss in yourself.',
    },
  },
  {
    region: 'castillo', answer: 'churras',
    prompt: {
      es: 'En las cuentas del castillo, alguien juntó el coste de alquilar una carreta por un día con el precio de comprarla de por vida. Quiero el refrán de las dos razas que nos recuerda que son partidas de clases diferentes.',
      en: 'In the castle accounts, someone lumped the cost of renting a cart for one day together with the price of buying it for life. Give me the saying about two breeds that reminds us these are different kinds of expense.',
    },
  },
];
