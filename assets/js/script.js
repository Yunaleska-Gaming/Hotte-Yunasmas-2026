const CALENDAR_EL = document.getElementById('calendar');
const CALENDAR_YEAR = 2026;
const CALENDAR_MONTH = 11;



function element(tag, className, text) {
    const el = document.createElement(tag);

    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;

    return el;
}



async function loadData() {
    try {
        const res = await fetch('assets/json/days.json', {
            cache: 'no-store'
        });

        if (!res.ok) {
            throw new Error(`Erreur HTTP : ${res.status}`);
        }

        renderCalendar(await res.json());

    } catch (e) {
        console.error('Échec de chargement days.json', e);

        CALENDAR_EL.replaceChildren(
            element(
                'p',
                'small',
                'Erreur de chargement du calendrier. Vérifie days.json.'
            )
        );
    }
}


function isUnlocked(dayNumber) {
    return new Date() >= new Date(
        CALENDAR_YEAR,
        CALENDAR_MONTH,
        dayNumber
    );
}


function renderQuestion(back, question) {


    if (!question) {
        back.append(
            element('div', 'offline', 'Offline'),
            element('div', 'questionNote', 'Je fais dodo ! (Ou pas)')
        );

        return;
    }



    back.append(
        element('div', 'questionHeading', 'Question bête du jour'),
        element('div', 'questionTitle', question.title)
    );


    const answers = question.answers.map(a => ({
        ...a,
        votes: Number.isSafeInteger(a.votes) && a.votes >= 0
            ? a.votes
            : 0
    }));



    const total = answers.reduce(
        (sum, a) => sum + a.votes,
        0
    );



    const max = Math.max(
        0,
        ...answers.map(a => a.votes)
    );

    const winners = answers.filter(
        a => a.votes === max
    );


    const list = element('div', 'questionAnswers');

    answers.forEach(a => {

        const item = element('div', 'answer');
        const label = element('div', 'answerLabel');

        label.append(
            element('span', 'answerName', a.label)
        );



        if (question.closed) {

            const percent = total
                ? a.votes / total * 100
                : 0;



            label.append(
                element(
                    'span',
                    'answerPercentage',
                    `${Math.round(percent)} %`
                )
            );



            const progress = element('div', 'answerProgress');
            const bar = element('div', 'answerBar');

            bar.style.width = `${percent}%`;

            progress.setAttribute('aria-hidden', 'true');
            progress.append(bar);

            item.append(label, progress);



            if (
                total &&
                winners.length === 1 &&
                a.votes === max
            ) {
                item.classList.add('winner');
            }

        } else {

            item.append(label);
        }

        list.append(item);
    });

    back.append(list);



    const note = element('div', 'questionNote');

    if (!question.closed) {

        note.classList.add('pendingNote');
        note.textContent = 'Résultats en fin de stream';

    } else if (!total) {

        note.classList.add('emptyNote');
        note.textContent = 'Aucun vote enregistré';

    } else if (winners.length > 1) {

        note.classList.add('tieNote');
        note.textContent = 'Égalité parfaite !';

    } else {

        note.classList.add('winnerNote');
        note.textContent = `${winners[0].label} a gagné !`;

    }

    back.append(note);


    if (question.closed) {

        back.append(
            element(
                'div',
                'voteCount',
                `${total} vote${total > 1 ? 's' : ''}`
            )
        );
    }
}



function renderCalendar(days) {

    CALENDAR_EL.replaceChildren();



    const offset = (
        new Date(
            CALENDAR_YEAR,
            CALENDAR_MONTH,
            1
        ).getDay() + 6
    ) % 7;



    for (let i = 0; i < offset; i++) {

        const empty = element('div', 'empty-day');

        empty.setAttribute('aria-hidden', 'true');

        CALENDAR_EL.append(empty);
    }



    days.forEach(day => {

        const card = element('article', 'card');

        const locked = !isUnlocked(day.day);

        if (locked) {
            card.classList.add('locked');
        }



        const flip = element('div', 'flip');

        flip.dataset.day = day.day;



        const front = element('div', 'face front');
        const picture = element('picture');

        const imageName = day.question === null
            ? 'offline.png'
            : `day-${day.day}.png`;



        const source = element('source');

        source.media = '(max-width: 700px)';
        source.srcset =
            `assets/images/mobile/${imageName}`;



        const img = element('img');

        img.src =
            `assets/images/desktop/${imageName}`;

        img.alt = `Planning du ${day.day} décembre`;

        picture.append(source, img);



        front.append(
            picture,
            element('div', 'dayBadge', day.day)
        );



        const back = element('div', 'face back');

        back.setAttribute('aria-hidden', 'true');

        flip.append(front, back);



        if (locked) {

            const overlay = element('div', 'lockOverlay');

            overlay.append(
                element(
                    'span',
                    'pad',
                    `Bloqué — Disponible le ${day.day} décembre`
                )
            );

            front.append(overlay);

            card.setAttribute(
                'aria-label',
                `Jour ${day.day} — Bloqué`
            );



        } else {

            renderQuestion(back, day.question);

            card.tabIndex = 0;

            card.setAttribute('role', 'button');
            card.setAttribute('aria-pressed', 'false');

            card.setAttribute(
                'aria-label',
                `Jour ${day.day} — Retourner la carte`
            );



            const toggle = () => {

                const flipped = flip.classList.toggle(
                    'is-flipped'
                );

                card.setAttribute(
                    'aria-pressed',
                    String(flipped)
                );

                front.setAttribute(
                    'aria-hidden',
                    String(flipped)
                );

                back.setAttribute(
                    'aria-hidden',
                    String(!flipped)
                );

                card.setAttribute(
                    'aria-label',
                    flipped
                        ? `Jour ${day.day} — ${back.textContent}`
                        : `Jour ${day.day} — Retourner la carte`
                );
            };



            card.addEventListener('click', toggle);


            card.addEventListener('keydown', e => {

                if (e.key === 'Enter' || e.key === ' ') {

                    e.preventDefault();

                    if (!e.repeat) {
                        toggle();
                    }
                }
            });
        }



        card.append(flip);

        CALENDAR_EL.append(card);
    });
}


loadData();