import CrmStatement from './CrmStatement';
import VoiceStage from './VoiceStage';

/** 스마트 CRM statement, then 이해하다: collect → map → what moves the rating → when it changed. */
export default function Act4Reviews() {
    return (
        <section>
            <CrmStatement />
            <VoiceStage />
        </section>
    );
}
