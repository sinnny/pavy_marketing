import UseScene from './UseScene';
import RecordScene from './RecordScene';
import './act5.css';

/** 고치다: 내세울 점 (customer sentences to reuse as copy), then 개선 기록 (one record along its status rail). */
export default function Act5Improve() {
    return (
        <section className="a5">
            <UseScene />
            <RecordScene />
        </section>
    );
}
