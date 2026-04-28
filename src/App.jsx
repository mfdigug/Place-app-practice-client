import { useEffect, useRef, useState } from "react";

export default function App() {
  const [input, setInput] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [location, setLocation] = useState(null);
  const [places, setPlaces] = useState([]);

  const timeoutRef = useRef(null);
  const sessionTokenRef = useRef(crypto.randomUUID());

  // Get User Location

  useEffect(() => {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocation({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude
        });
      },
      (err) => {
        console.log("Location unavailablem using fallback", err)
        // fallback location = Melbourne CBD
        setLocation({
          lat: -37.8136,
          lng: 144.9631
        })
      }
    )
  }, []);

  // fetch autocomplete api
  const searchPlaces = async (text) => {
    if(!text) return;
    const lat = location?.lat;
    const lng = location?.lng;

    const url = `http://127.0.0.1:5000/autocomplete?input=${text}` 
    + (lat && lng ? `&lat=${lat}&lng=${lng}` : "") 
    + `&sessionToken=${sessionTokenRef.current}`;

    try {
      const res = await fetch(url)
      const data = await res.json();

      setSuggestions(data.results || []);
    } catch (err) {
      console.error("Autocomplete error:", err);
    }
  };

  // fetch places api
  const fetchPlaces = async (lat, lng) => {
    try {
      const res = await fetch(`http://127.0.0.1:5000/places?location=${lat},${lng}`);
      const data = await res.json();
      setPlaces(data.results || [])
    } catch (err) {
      console.error("Places error:", err);
    }
  }

  // handle typing debounced

  const handleChange = (value) => {
    setInput(value);
    clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => {
      if(value.trim()) {
        searchPlaces(value);
      } else {
        setSuggestions([])
      }
    }, 300);
  };

  // handle suggestion click
  const handleSelect = (suggestion) => {
    setInput(suggestion.description);
    setSuggestions([]);

    if (location) {
      fetchPlaces(location.lat, location.lng);
    }
  };

  return (
    <div style={{ padding: 20, fontFamily: "Arial"}}>
      <h1>Places Finder</h1>
      <p style={{color: "#666"}}>
        {location 
          ? "Using your location"
          : "Detecting location..."}
      </p>
      


      <input
        value={input || ""}
        placeholder="Search for cafés, restaurants"
        onChange={(e) => handleChange(e.target.value)}
        style={{
          width: 320,
          padding: 10,
          fontSize: 14
        }}
      />

      {suggestions.length > 0 && (
        <div
        style={{
          border: "1px solid #ddd",
          width: 320,
          marginTop: 5,
          background: "white"
        }}>
        {suggestions.map((s) => (
          <div
            key={s.place_id}
            onClick={() => handleSelect(s)}
            style={{
              padding:10, 
              cursor: "pointer", 
              borderBottom: "1px solid #eee"
            }}>
              {s.description}
            </div>
        ))}
      </div>
      )}

      <div style={{marginTop: 30}}>
        <h2>Nearby Places</h2>
        {places.length === 0 ? (
          <p>No places loaded yet</p>
        ) : (
          places.map((p) => (
            <div key={p.place_id}
            style={{
              border: "1px solid #ddd",
              padding: 10,
              marginBottom: 10,
              width: 400
            }}>
              <h3 style={{margin: 0}}>{p.name}</h3>
              <p style={{margin: "4px 0"}}>{p.address}</p>
              <p style={{margin: 0}}>⭐ {p.rating ?? "N/A"}</p>
            </div>
          ))
        )}
      </div>
   </div>
  )
}