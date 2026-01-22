import { useState, useCallback, useRef, useEffect } from 'react';

interface ZoomPanState {
    zoom: number;
    panOffset: number;
}

interface UseChartZoomReturn {
    zoom: number;
    panOffset: number;
    visibleRange: { start: number; end: number };
    handleWheel: (e: WheelEvent) => void;
    handleDrag: (deltaX: number) => void;
    zoomIn: () => void;
    zoomOut: () => void;
    reset: () => void;
}

export function useChartZoom(dataLength: number): UseChartZoomReturn {
    const [state, setState] = useState<ZoomPanState>({
        zoom: 1,
        panOffset: 0,
    });

    const stateRef = useRef(state);
    useEffect(() => {
        stateRef.current = state;
    }, [state]);

    const visibleRange = useCallback((): { start: number; end: number } => {
        const { zoom, panOffset } = stateRef.current;
        const visibleCount = Math.max(10, Math.floor(dataLength / zoom));
        const maxOffset = Math.max(0, dataLength - visibleCount);
        const clampedOffset = Math.max(0, Math.min(maxOffset, panOffset));

        return {
            start: clampedOffset,
            end: Math.min(dataLength, clampedOffset + visibleCount),
        };
    }, [dataLength]);

    const handleWheel = useCallback(
        (e: WheelEvent) => {
            e.preventDefault();
            const delta = e.deltaY > 0 ? 0.9 : 1.1; // Zoom out / Zoom in
            setState((prev) => {
                const newZoom = Math.max(1, Math.min(10, prev.zoom * delta));
                return { ...prev, zoom: newZoom };
            });
        },
        []
    );

    const handleDrag = useCallback(
        (deltaX: number) => {
            setState((prev) => {
                const sensitivity = prev.zoom * 0.5;
                const newOffset = prev.panOffset - deltaX * sensitivity;
                const visibleCount = Math.max(10, Math.floor(dataLength / prev.zoom));
                const maxOffset = Math.max(0, dataLength - visibleCount);
                const clampedOffset = Math.max(0, Math.min(maxOffset, newOffset));
                return { ...prev, panOffset: clampedOffset };
            });
        },
        [dataLength]
    );

    const zoomIn = useCallback(() => {
        setState((prev) => ({
            ...prev,
            zoom: Math.min(10, prev.zoom * 1.2),
        }));
    }, []);

    const zoomOut = useCallback(() => {
        setState((prev) => ({
            ...prev,
            zoom: Math.max(1, prev.zoom / 1.2),
        }));
    }, []);

    const reset = useCallback(() => {
        setState({ zoom: 1, panOffset: 0 });
    }, []);

    return {
        zoom: state.zoom,
        panOffset: state.panOffset,
        visibleRange: visibleRange(),
        handleWheel,
        handleDrag,
        zoomIn,
        zoomOut,
        reset,
    };
}
