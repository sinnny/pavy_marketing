import FinalCall from './FinalCall';
import StepsScene, { StartNotes } from './StepsScene';
import './act6.css';
import './act6-card-states.css';
import './act6-card.css';

/** 시작하다: four install steps with one console card that becomes each step's card, then the final call. */
export default function Act6Start() {
    return (
        <section className="a6">
            <StepsScene />
            <StartNotes className="a6-notes--narrow" />
            <FinalCall />
        </section>
    );
}
