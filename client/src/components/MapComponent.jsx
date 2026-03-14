import React from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMapEvents, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import 'leaflet-routing-machine/dist/leaflet-routing-machine.css';
import L from 'leaflet';
import 'leaflet-routing-machine';
import { useMemo, useRef, useState, useEffect } from 'react';

// Fix for default marker icon issues in React-Leaflet
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';

let DefaultIcon = L.icon({
  iconUrl: icon,
  shadowUrl: iconShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41]
});

L.Marker.prototype.options.icon = DefaultIcon;



function DraggableMarker({ position, label, onDragEnd }) {
  const markerRef = useRef(null)
  const eventHandlers = useMemo(
    () => ({
      dragend() {
        const marker = markerRef.current
        if (marker != null) {
          onDragEnd(marker.getLatLng())
        }
      },
    }),
    [],
  )

  return (
    <Marker
      draggable={true}
      eventHandlers={eventHandlers}
      position={position}
      ref={markerRef}>
      <Popup minWidth={90}>
        <span>{label}</span>
      </Popup>
    </Marker>
  )
}

const MapComponent = ({ route, sourceCoords, destCoords, onSourceChange, onDestChange, cabLocation }) => {
  const defaultPosition = [20.5937, 78.9629]; // India Center
  const indiaBounds = [
    [6.5, 68.0],   // Southwest
    [37.0, 97.0]   // Northeast (as per user request)
  ];

  return (
    <div style={{ height: '100%', width: '100%' }}>
      <MapContainer
        center={defaultPosition}
        zoom={5}
        minZoom={4}
        maxBounds={indiaBounds}
        maxBoundsViscosity={1.0}
        scrollWheelZoom={true}
        style={{ height: '100%', width: '100%', borderRadius: 0, zIndex: 0 }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <MapReCenter sourceCoords={sourceCoords} />

        {sourceCoords && (
          onSourceChange ? (
            <DraggableMarker
              position={sourceCoords}
              label="Start (Drag me!)"
              onDragEnd={onSourceChange}
            />
          ) : (
            <Marker position={sourceCoords}>
              <Popup>Start</Popup>
            </Marker>
          )
        )}

        {destCoords && (
          onDestChange ? (
            <DraggableMarker
              position={destCoords}
              label="End (Drag me!)"
              onDragEnd={onDestChange}
            />
          ) : (
            <Marker position={destCoords} icon={DefaultIcon}>
              <Popup>End</Popup>
            </Marker>
          )
        )}

        {sourceCoords && destCoords && (
          <RoutingMachine sourceCoords={sourceCoords} destCoords={destCoords} />
        )}

        {cabLocation && (
          <Marker position={cabLocation} icon={DefaultIcon}>
            <Popup>Cab is here! 🚕</Popup>
          </Marker>
        )}


      </MapContainer>
    </div>
  );
};

// Routing Machine Component
const RoutingMachine = ({ sourceCoords, destCoords }) => {
  const map = useMap();

  useEffect(() => {
    if (!map || !sourceCoords || !destCoords) return;

    const routingControl = L.Routing.control({
      waypoints: [
        L.latLng(sourceCoords[0], sourceCoords[1]),
        L.latLng(destCoords[0], destCoords[1])
      ],
      lineOptions: {
        styles: [{ color: 'blue', weight: 6, opacity: 0.7 }]
      },
      addWaypoints: false,
      draggableWaypoints: false,
      fitSelectedRoutes: true,
      showAlternatives: false,
      createMarker: function () { return null; } // Hide extra markers from routing library
    }).addTo(map);

    return () => map.removeControl(routingControl);
  }, [map, sourceCoords, destCoords]);

  return null;
};

// Component to update map center when route changes
const MapReCenter = ({ sourceCoords }) => {
  const map = useMapEvents({});
  useEffect(() => {
    if (sourceCoords) {
      map.flyTo(sourceCoords, 13);
    }
  }, [sourceCoords, map]);

  // Fix for map freezing/stuck issues
  useEffect(() => {
    setTimeout(() => {
      map.invalidateSize();
    }, 300);
  }, [map]);

  return null;
};


export default MapComponent;
