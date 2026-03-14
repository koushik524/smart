import React, { useState } from 'react';
import MapComponent from '../components/MapComponent';
import BookingPanel from '../components/BookingPanel';

function Home({ activeService, setActiveService }) {
    const [selectedRoute, setSelectedRoute] = useState(null);
    const [sourceCoords, setSourceCoords] = useState(null);
    const [destCoords, setDestCoords] = useState(null);
    const [cabLocation, setCabLocation] = useState(null);

    const handleRouteFound = (route, startCoords, endCoords) => {
        setSelectedRoute(route);
        setSourceCoords(startCoords);
        setDestCoords(endCoords);
    };

    const handleCabLocationUpdate = (coords) => {
        setCabLocation(coords);
    };

    return (
        <div style={{ position: 'relative', width: '100vw', height: 'calc(100vh - 72px)', overflow: 'hidden' }}>
            {/* Booking Panel floats on top */}
            <BookingPanel 
                activeService={activeService} 
                onRouteFound={handleRouteFound} 
                onCabLocationUpdate={handleCabLocationUpdate} 
            />

            {/* Main Map Background */}
            <div style={{ width: '100%', height: '100%', zIndex: 0 }}>
                <MapComponent
                    route={selectedRoute}
                    sourceCoords={sourceCoords}
                    destCoords={destCoords}
                    onSourceChange={() => {}} // MapComponent handles drag internally but calls this, we can ignore or sync
                    onDestChange={() => {}}
                    cabLocation={cabLocation}
                />
            </div>
        </div>
    );
}

export default Home;
