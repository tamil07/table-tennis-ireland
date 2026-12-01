import { useState } from "react";

// The club hall. Google's short link is the one the club gave us; Apple Maps uses the same pin's coordinates
// (taken from the resolved Google Maps place) so both apps open the same location.
const HALL = {
  name: "James Kenneally Sports Hall",
  googleUrl: "https://maps.app.goo.gl/PmYo8e33BFuLS6Mo7",
  lat: 51.9031185,
  lng: -8.50394,
};

export const mapLinks = {
  google: HALL.googleUrl,
  apple: `https://maps.apple.com/?ll=${HALL.lat},${HALL.lng}&q=${encodeURIComponent(HALL.name)}`,
};

export function MapLinks() {
  const [shown, setShown] = useState(false);
  const embed = `https://www.google.com/maps?q=${encodeURIComponent(`${HALL.name}, Hollyhill Lane, Gurranabraher, Cork, T23 W880`)}&output=embed`;
  return (
    <div className="map-placeholder">
      <p>{HALL.name}, Hollyhill Lane, Gurranabraher, Cork, T23 W880</p>
      <p className="map-links">
        <a href={mapLinks.google} target="_blank" rel="noopener">Open in Google Maps →</a>
        {" · "}
        <a href={mapLinks.apple} target="_blank" rel="noopener">Open in Apple Maps →</a>
      </p>
      <p>Showing the map loads it from Google, which receives your IP address.</p>
      <button type="button" onClick={() => setShown((current) => !current)}>
        {shown ? "Hide map" : "Show map"}
      </button>
      {shown && (
        <iframe
          src={embed}
          title="Google map showing James Kenneally Sports Hall"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          width="100%"
          height="320"
        />
      )}
    </div>
  );
}
