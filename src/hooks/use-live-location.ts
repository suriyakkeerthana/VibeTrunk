import { useCallback, useEffect, useRef, useState } from "react";

export type GpsStatus = "active" | "inactive" | "searching";

interface UseLiveLocationOptions {
  onUnavailable?: () => void;
}

const formatCoordinateAddress = (lat: number, lng: number) =>
  `${lat.toFixed(6)}, ${lng.toFixed(6)}`;

const getLocationErrorMessage = (error: GeolocationPositionError) => {
  if (error.code === error.PERMISSION_DENIED) {
    return "Location permission denied. Enable location in browser settings.";
  }

  if (error.code === error.POSITION_UNAVAILABLE) {
    return "Location unavailable. Move to open sky and retry.";
  }

  return "Location timed out. Please retry.";
};

export function useLiveLocation({ onUnavailable }: UseLiveLocationOptions = {}) {
  const [gpsStatus, setGpsStatus] = useState<GpsStatus>("searching");
  const [latitude, setLatitude] = useState<number | undefined>();
  const [longitude, setLongitude] = useState<number | undefined>();
  const [address, setAddress] = useState("");

  const watchIdRef = useRef<number | null>(null);
  const timeoutIdRef = useRef<number | null>(null);
  const reverseGeocodeAbortRef = useRef<AbortController | null>(null);
  const isMountedRef = useRef(false);
  const lowAccuracyFallbackTriedRef = useRef(false);
  const lastGeocodeKeyRef = useRef("");

  const clearTracking = useCallback(() => {
    if (watchIdRef.current != null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }

    if (timeoutIdRef.current != null) {
      window.clearTimeout(timeoutIdRef.current);
      timeoutIdRef.current = null;
    }

    reverseGeocodeAbortRef.current?.abort();
    reverseGeocodeAbortRef.current = null;
  }, []);

  useEffect(() => {
    isMountedRef.current = true;

    return () => {
      isMountedRef.current = false;
      clearTracking();
    };
  }, [clearTracking]);

  const setInactiveState = useCallback((message: string) => {
    if (!isMountedRef.current) return;

    if (timeoutIdRef.current != null) {
      window.clearTimeout(timeoutIdRef.current);
      timeoutIdRef.current = null;
    }

    setGpsStatus("inactive");
    setAddress(message);
    onUnavailable?.();
  }, [onUnavailable]);

  const reverseGeocode = useCallback(async (lat: number, lng: number) => {
    const geocodeKey = `${lat.toFixed(4)},${lng.toFixed(4)}`;
    if (lastGeocodeKeyRef.current === geocodeKey) return;

    lastGeocodeKeyRef.current = geocodeKey;
    reverseGeocodeAbortRef.current?.abort();

    const controller = new AbortController();
    reverseGeocodeAbortRef.current = controller;

    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json&zoom=16&addressdetails=1`,
        {
          headers: { "Accept-Language": "en" },
          signal: controller.signal,
        }
      );

      if (!response.ok) {
        throw new Error(`Reverse geocoding failed with ${response.status}`);
      }

      const data = await response.json();
      if (!isMountedRef.current || controller.signal.aborted) return;

      setAddress(
        data?.display_name
          ? data.display_name.split(", ").slice(0, 3).join(", ")
          : formatCoordinateAddress(lat, lng)
      );
    } catch {
      if (!isMountedRef.current || controller.signal.aborted) return;
      setAddress(formatCoordinateAddress(lat, lng));
    }
  }, []);

  const handleSuccess = useCallback((position: GeolocationPosition) => {
    if (!isMountedRef.current) return;

    if (timeoutIdRef.current != null) {
      window.clearTimeout(timeoutIdRef.current);
      timeoutIdRef.current = null;
    }

    lowAccuracyFallbackTriedRef.current = false;

    const lat = position.coords.latitude;
    const lng = position.coords.longitude;

    setLatitude(lat);
    setLongitude(lng);
    setGpsStatus("active");
    setAddress(formatCoordinateAddress(lat, lng));
    void reverseGeocode(lat, lng);
  }, [reverseGeocode]);

  const requestLowAccuracyFallback = useCallback(() => {
    if (!navigator.geolocation || lowAccuracyFallbackTriedRef.current) return;

    lowAccuracyFallbackTriedRef.current = true;
    navigator.geolocation.getCurrentPosition(
      handleSuccess,
      (error) => setInactiveState(getLocationErrorMessage(error)),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 }
    );
  }, [handleSuccess, setInactiveState]);

  const handleInitialError = useCallback((error: GeolocationPositionError) => {
    if (error.code === error.TIMEOUT || error.code === error.POSITION_UNAVAILABLE) {
      requestLowAccuracyFallback();
      return;
    }

    setInactiveState(getLocationErrorMessage(error));
  }, [requestLowAccuracyFallback, setInactiveState]);

  const handleWatchError = useCallback((error: GeolocationPositionError) => {
    if (!isMountedRef.current) return;

    if (error.code === error.POSITION_UNAVAILABLE || error.code === error.TIMEOUT) {
      setGpsStatus("inactive");
      setAddress(getLocationErrorMessage(error));
      onUnavailable?.();
      return;
    }

    setInactiveState(getLocationErrorMessage(error));
  }, [onUnavailable, setInactiveState]);

  const startTracking = useCallback(() => {
    clearTracking();
    lowAccuracyFallbackTriedRef.current = false;
    lastGeocodeKeyRef.current = "";

    if (!navigator.geolocation) {
      setInactiveState("GPS not supported on this device");
      return;
    }

    setGpsStatus("searching");
    setAddress("Fetching current location...");

    if ("permissions" in navigator && navigator.permissions?.query) {
      navigator.permissions
        .query({ name: "geolocation" as PermissionName })
        .then((result) => {
          if (result.state === "denied") {
            setInactiveState("Location permission denied. Enable location in browser settings.");
          }
        })
        .catch(() => undefined);
    }

    timeoutIdRef.current = window.setTimeout(() => {
      if (!isMountedRef.current) return;

      setGpsStatus((current) => (current === "searching" ? "inactive" : current));
      setAddress((current) =>
        current && current !== "Fetching current location..."
          ? current
          : "Still searching for a GPS signal. Move outdoors and retry."
      );
      onUnavailable?.();
    }, 12000);

    navigator.geolocation.getCurrentPosition(handleSuccess, handleInitialError, {
      enableHighAccuracy: true,
      timeout: 12000,
      maximumAge: 0,
    });

    watchIdRef.current = navigator.geolocation.watchPosition(handleSuccess, handleWatchError, {
      enableHighAccuracy: true,
      timeout: 15000,
      maximumAge: 5000,
    });
  }, [clearTracking, handleInitialError, handleSuccess, handleWatchError, onUnavailable, setInactiveState]);

  useEffect(() => {
    startTracking();
    return clearTracking;
  }, [clearTracking, startTracking]);

  const retry = useCallback(() => {
    startTracking();
  }, [startTracking]);

  return {
    gpsStatus,
    latitude,
    longitude,
    address,
    retry,
  };
}
