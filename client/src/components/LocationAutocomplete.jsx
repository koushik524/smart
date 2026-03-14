import React, { useState, useEffect, useRef } from 'react';
import './LocationAutocomplete.css';

const LocationAutocomplete = ({ 
  value, 
  onChange, 
  placeholder, 
  className,
  onLocationSelect 
}) => {
  const [query, setQuery] = useState(value || '');
  const [suggestions, setSuggestions] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const wrapperRef = useRef(null);
  const inputRef = useRef(null);

  // Sync external value changes
  useEffect(() => {
    setQuery(value || '');
  }, [value]);

  // Handle click outside to close dropdown
  useEffect(() => {
    function handleClickOutside(event) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [wrapperRef]);

  // Debounced API call to Photon
  useEffect(() => {
    const fetchPlaces = async () => {
      if (query.length < 3) {
        setSuggestions([]);
        return;
      }
      
      // Don't search if the query perfectly matches the currently selected value 
      // (prevents re-opening the dropdown right after selection)
      if (value && query === value) {
         return;
      }

      setIsLoading(true);
      try {
        // We add 'lat=20.5937&lon=78.9629' to bias results slightly towards India as requested previously
        const res = await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(query)}&limit=5&lat=20.5937&lon=78.9629`);
        const data = await res.json();
        
        if (data.features) {
          const formattedSuggestions = data.features.map(f => {
            const props = f.properties;
            const nameParts = [props.name, props.city, props.state, props.country].filter(Boolean);
            // Deduplicate parts (e.g. City City State Country -> City State Country)
            const uniqueParts = [...new Set(nameParts)];
            
            return {
              id: props.osm_id,
              displayName: uniqueParts.join(', '),
              lat: f.geometry.coordinates[1],
              lon: f.geometry.coordinates[0],
              raw: f
            };
          }).filter((v, i, a) => a.findIndex(t => (t.displayName === v.displayName)) === i); // Deduplicate exact same display names
          
          setSuggestions(formattedSuggestions);
          setIsOpen(formattedSuggestions.length > 0);
        }
      } catch (err) {
        console.error("Geocoding autocomplete error:", err);
      } finally {
        setIsLoading(false);
      }
    };

    const timerId = setTimeout(() => {
      fetchPlaces();
    }, 400); // 400ms debounce

    return () => clearTimeout(timerId);
  }, [query, value]);

  const handleInputChange = (e) => {
    const newVal = e.target.value;
    setQuery(newVal);
    onChange(newVal); // Let parent know text changed
    
    if (newVal.length === 0) {
      setSuggestions([]);
      setIsOpen(false);
    }
  };

  const handleSelect = (suggestion) => {
    setQuery(suggestion.displayName);
    onChange(suggestion.displayName);
    setIsOpen(false);
    
    if (onLocationSelect) {
      onLocationSelect(suggestion); // Pass full object with lat/lon to parent
    }
  };

  return (
    <div className="location-autocomplete-wrapper" ref={wrapperRef}>
      <input
        ref={inputRef}
        type="text"
        className={`location-autocomplete-input ${className || ''}`}
        placeholder={placeholder}
        value={query}
        onChange={handleInputChange}
        onFocus={() => {
            if (suggestions.length > 0) setIsOpen(true);
        }}
        autoComplete="off"
      />
      
      {isLoading && (
        <div className="location-autocomplete-spinner"></div>
      )}

      {isOpen && suggestions.length > 0 && (
        <ul className="location-autocomplete-dropdown">
          {suggestions.map((suggestion, index) => (
            <li 
              key={`${suggestion.id}-${index}`} 
              onClick={() => handleSelect(suggestion)}
              className="location-autocomplete-item"
            >
              <span className="location-icon">📍</span>
              <div className="location-text">
                  <div className="location-main-name">{suggestion.raw.properties.name}</div>
                  <div className="location-sub-name">
                    {[suggestion.raw.properties.city, suggestion.raw.properties.state, suggestion.raw.properties.country].filter(Boolean).join(', ')}
                  </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default LocationAutocomplete;
