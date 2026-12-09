import { Component, Suspense, type ReactNode } from 'react';

interface ActSlotProps {
    /** Act name, for the hidden marker left behind when the act fails. */
    name: string;
    children: ReactNode;
}

interface ActSlotState {
    hasError: boolean;
}

/**
 * One act's error boundary and Suspense fallback, so a broken or still-loading act leaves a quiet night
 * gap instead of blanking the page for the other acts. React 19 still logs the caught error to the console.
 */
export default class ActSlot extends Component<ActSlotProps, ActSlotState> {
    state: ActSlotState = { hasError: false };

    static getDerivedStateFromError(): ActSlotState {
        return { hasError: true };
    }

    render() {
        if (this.state.hasError) return <div data-act-error={this.props.name} className="min-h-screen" aria-hidden="true" />;
        return <Suspense fallback={<div className="min-h-screen" aria-hidden="true" />}>{this.props.children}</Suspense>;
    }
}
