import React, { useState, useEffect, useRef } from 'react';
import { io } from "socket.io-client";
import { Link, useNavigate } from 'react-router-dom';
import LocationAutocomplete from './LocationAutocomplete';
import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import './BookingPanel.css';

const getCoordinates = async (place) => {
    if (!place) throw new Error("Location cannot be empty");
    const queries = [
        place,
        `${place}, Hyderabad, Telangana, India`,
        `${place}, Hyderabad`,
        `${place}, India`
    ];
    for (const q of queries) {
        const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(q)}`;
        try {
            const res = await fetch(url, { headers: { "Accept": "application/json" } });
            const data = await res.json();
            if (data && data.length > 0) {
                return { lat: parseFloat(data[0].lat), lon: parseFloat(data[0].lon) };
            }
        } catch (err) {
            console.error("Geocoding fetch error:", err);
        }
    }
    throw new Error(`Could not find location: ${place}. Please try a more specific name.`);
};

function BookingPanel({ activeService, onRouteFound, onCabLocationUpdate }) {
    const [source, setSource] = useState('');
    const [destination, setDestination] = useState('');
    const [routes, setRoutes] = useState([]);
    const [selectedRoute, setSelectedRoute] = useState(null);
    const [sourceCoords, setSourceCoords] = useState(null);
    const [destCoords, setDestCoords] = useState(null);

    const [hotels, setHotels] = useState([]);
    const [flights, setFlights] = useState([]);
    const [busTickets, setBusTickets] = useState([]);
    
    // We get activeService from props now
    // const [activeService, setActiveService] = useState('cab'); 
    
    const [flightSearch, setFlightSearch] = useState({
        from: '',
        to: '',
        date: '',
        tripType: 'one-way',
        passengers: 1
    });
    const [busSearch, setBusSearch] = useState({
        from: '',
        to: '',
        date: '',
        passengers: 1
    });
    const [filteredFlights, setFilteredFlights] = useState([]);
    const [filteredBusTickets, setFilteredBusTickets] = useState([]);
    const [confirmedFlight, setConfirmedFlight] = useState(null);
    const [confirmedBus, setConfirmedBus] = useState(null);
    const [loading, setLoading] = useState(false);
    const [user, setUser] = useState(null);

    // ... (keep auth state)
    const [availableCabs, setAvailableCabs] = useState([]);
    const [showCabs, setShowCabs] = useState(false);
    const [bookingMsg, setBookingMsg] = useState('');
    const [bookingDetails, setBookingDetails] = useState(null);
    const [currentTime, setCurrentTime] = useState(new Date());
    const [chatMessages, setChatMessages] = useState([]);
    const [chatInput, setChatInput] = useState("");
    const [showChat, setShowChat] = useState(false);
    const [isCancelling, setIsCancelling] = useState(false);
    const [toast, setToast] = useState({ show: false, message: '', type: 'success' });

    const showToast = (message, type = 'success') => {
        setToast({ show: true, message, type });
        setTimeout(() => setToast({ show: false, message: '', type: 'success' }), 4000);
    };

    const socketRef = useRef(null);
    const cabMarkerRef = useRef(null);

    const navigate = useNavigate();

    useEffect(() => {
        // ... (keep useEffect)
        const loggedInUser = localStorage.getItem('user');
        if (loggedInUser) {
            setUser(JSON.parse(loggedInUser));
        }

        fetch(`${import.meta.env.VITE_API_URL}/api/recommendations`)
            .then(res => res.json())
            .then(data => setHotels(data))
            .catch(err => console.error("Error fetching hotels:", err));

        fetch(`${import.meta.env.VITE_API_URL}/api/flights`)
            .then(res => res.json())
            .then(data => { setFlights(data); setFilteredFlights(data); })
            .catch(err => console.error("Error fetching flights:", err));

        fetch(`${import.meta.env.VITE_API_URL}/api/bus_tickets`)
            .then(res => res.json())
            .then(data => { setBusTickets(data); setFilteredBusTickets(data); })
            .catch(err => console.error("Error fetching bus tickets:", err));

        // Live Clock Interval
        const clockInterval = setInterval(() => {
            setCurrentTime(new Date());
        }, 1000);

        // Connect Socket.IO
        socketRef.current = io(import.meta.env.VITE_API_URL);

        socketRef.current.on("receive_message", (data) => {
            setChatMessages(prev => [...prev, data]);
        });

        return () => {
            if (socketRef.current) socketRef.current.disconnect();
            clearInterval(clockInterval);
        };
    }, []);

    // Poll for ride status
    useEffect(() => {
        let interval;
        if (bookingDetails && bookingDetails.status !== 'completed' && bookingDetails.status !== 'cancelled') {
            interval = setInterval(async () => {
                try {
                    const token = localStorage.getItem('token');
                    const res = await fetch(`${import.meta.env.VITE_API_URL}/api/ride_status/${bookingDetails.booking_id}`, {
                        headers: { 'Authorization': `Bearer ${token}` }
                    });
                    if (res.ok) {
                        const data = await res.json();
                        // Safely update status and only update cab if it exists in response
                        setBookingDetails(prev => ({
                            ...prev,
                            status: data.status,
                            cab: data.cab || prev?.cab // Fallback to prev cab if data.cab is null
                        }));
                    }
                } catch (err) {
                    console.error("Error updating ride status", err);
                }
            }, 5000); // Check every 5 seconds
        }
        return () => clearInterval(interval);
    }, [bookingDetails]);

    // AI Command Listener
    useEffect(() => {
        const handleAICommand = (e) => {
            const { type, source: aiSource, destination: aiDest, date } = e.detail;
            
            if (type === 'cab') {
                // If App.jsx is managing service state, it should ideally listen, but panel can still react locally to form fills
                setSource(aiSource || '');
                setDestination(aiDest || '');
                
                if (aiSource && aiDest) {
                    setLoading(true);
                    (async () => {
                        try {
                            const start = await getCoordinates(source);
                            const end = await getCoordinates(destination);
                            const url = `https://router.project-osrm.org/route/v1/driving/${start.lon},${start.lat};${end.lon},${end.lat}?overview=full&geometries=geojson`;
                            
                            const osrmRes = await fetch(url);
                            const osrmData = await osrmRes.json();
                            
                            if (!osrmData.routes || osrmData.routes.length === 0) throw new Error("No driving route found.");
                            
                            const osrmRoute = osrmData.routes[0];
                            const dist_km = (osrmRoute.distance / 1000).toFixed(2);
                            const duration_mins = Math.max(5, Math.round(osrmRoute.duration / 60));
                            const latlngs = osrmRoute.geometry.coordinates.map(c => [c[1], c[0]]);

                            const generatedRoutes = [
                                { id: "fastest", label: "Fastest 🟢", mode: "car", icon: "🚗", distance: `${dist_km} km`, duration: `${duration_mins} mins`, cost: `₹${Math.round(dist_km * 15 + 50)}`, emissions: "High", path: latlngs },
                                { id: "cheapest", label: "Cheapest 🟡", mode: "bike", icon: "🏍️", distance: `${dist_km} km`, duration: `${Math.round(duration_mins * 0.9)} mins`, cost: `₹${Math.round(dist_km * 8 + 20)}`, emissions: "Low", path: latlngs },
                                { id: "premium", label: "Premium 🟣", mode: "suv", icon: "🚙", distance: `${dist_km} km`, duration: `${duration_mins} mins`, cost: `₹${Math.round(dist_km * 25 + 100)}`, emissions: "High", path: latlngs }
                            ];
                            
                            setRoutes(generatedRoutes);
                            setSelectedRoute(generatedRoutes[0]);
                            setSourceCoords([start.lat, start.lon]);
                            setDestCoords([end.lat, end.lon]);
                            
                            // Let parent know about route to draw map
                            if (onRouteFound) onRouteFound(generatedRoutes[0], [start.lat, start.lon], [end.lat, end.lon]);
                            
                        } catch (err) {
                            console.error(err);
                            showToast(err.message || "Could not calculate AI route.", "error");
                            setSourceCoords(null);
                            setDestCoords(null);
                            setSelectedRoute(null);
                            setRoutes([]);
                            if (onRouteFound) onRouteFound(null, null, null);
                        }
                        setLoading(false);
                    })();
                }
            } else if (type === 'flight') {
                setFlightSearch(prev => {
                    const newSearch = { ...prev, from: aiSource || '', to: aiDest || '' };
                    if (date) newSearch.date = date;
                    return newSearch;
                });
                
                if (aiSource || aiDest) {
                    const filtered = flights.filter(f =>
                        (!aiSource || f.from_city.toLowerCase().includes(aiSource.toLowerCase())) &&
                        (!aiDest || f.to_city.toLowerCase().includes(aiDest.toLowerCase()))
                    );
                    setFilteredFlights(filtered);
                }
            } else if (type === 'bus') {
                setBusSearch(prev => {
                    const newSearch = { ...prev, from: aiSource || '', to: aiDest || '' };
                    if (date) newSearch.date = date;
                    return newSearch;
                });
                
                if (aiSource || aiDest) {
                    const filtered = busTickets.filter(b =>
                        (!aiSource || b.from_city.toLowerCase().includes(aiSource.toLowerCase())) &&
                        (!aiDest || b.to_city.toLowerCase().includes(aiDest.toLowerCase()))
                    );
                    setFilteredBusTickets(filtered);
                }
            }
        };

        window.addEventListener('ai_search_command', handleAICommand);
        return () => window.removeEventListener('ai_search_command', handleAICommand);
    }, [flights, busTickets]);

    // Live Tracking Effect
    useEffect(() => {
        if (bookingDetails && bookingDetails.status === 'arriving' && sourceCoords) {
            // Basic start tracking based on source coords when arriving starts
            // In a real app driver handles this. Here we simulate triggering it.
            if (socketRef.current) {
                socketRef.current.emit("start_tracking", {
                    booking_id: bookingDetails.booking_id,
                    start_lat: sourceCoords[0], // Simulate starting near user
                    start_lon: sourceCoords[1]
                });

                socketRef.current.on("cab_location", (data) => {
                    if (data.booking_id === bookingDetails.booking_id) {
                        setCabLocation([data.lat, data.lon]);
                        if (onCabLocationUpdate) onCabLocationUpdate([data.lat, data.lon]);
                    }
                });
            }
        }
    }, [bookingDetails?.status]); // Re-run when status changes

    const [cabLocation, setCabLocation] = useState(null);

    const handleCallDriver = () => {
        if (socketRef.current && bookingDetails) {
            const username = user ? user.username : "User";
            socketRef.current.emit("call_driver", {
                booking_id: bookingDetails.booking_id,
                username: username
            });

            // Trigger real call link
            if (bookingDetails.cab?.phone) {
                window.location.href = `tel:${bookingDetails.cab.phone}`;
            } else {
                window.location.href = "tel:+919999999999";
            }
            setShowChat(true);
        } else {
            alert("Calling driver... 📞 (Simulated)");
            window.location.href = "tel:+919999999999";
        }
    };

    const handleSendMessage = () => {
        if (!chatInput.trim()) return;
        if (socketRef.current) {
            const msgData = {
                sender: user ? user.username : "User",
                message: chatInput,
                bookingId: bookingDetails?.booking_id
            };
            socketRef.current.emit("send_message", msgData);
            setChatInput("");
        }
    };

    const handleCancelRide = async () => {
        if (!bookingDetails || !bookingDetails.booking_id) {
            alert("No active booking found.");
            return;
        }

        // Frontend check for status (backend also checks)
        if (['on_trip', 'completed'].includes(bookingDetails.status)) {
            showToast("Cannot cancel ride now as it is " + bookingDetails.status.replace("_", " "), "error");
            return;
        }

        if (!window.confirm("Are you sure you want to cancel?")) return;

        try {
            const token = localStorage.getItem('token');
            const res = await fetch(`${import.meta.env.VITE_API_URL}/api/cancel_booking`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ booking_id: bookingDetails.booking_id })
            });
            const data = await res.json();
            if (res.ok) {
                setIsCancelling(true);

                // Animation delay
                setTimeout(() => {
                    setBookingDetails(null);
                    setIsCancelling(false);
                    setBookingMsg("✅ Booking Cancelled Successfully");
                }, 500);

                // Optional: Hide message after 5 seconds
                setTimeout(() => setBookingMsg(''), 5000);
                showToast("Booking Cancelled Successfully");
            } else {
                showToast(data.error || "Cancellation failed", "error");
            }
        } catch (err) {
            console.error("Error canceling:", err);
            alert("Error connecting to server.");
        }
    };

    const showPaymentAnimation = () => {
        const div = document.createElement("div");
        div.className = "payment-popup";
        div.innerHTML = "Processing Payment 💳...";
        document.body.appendChild(div);

        setTimeout(() => {
            div.innerHTML = "Payment Successful ✅";
        }, 2000);

        setTimeout(() => {
            div.remove();
        }, 4000);
    };

    // Watch for completion to show payment
    useEffect(() => {
        if (bookingDetails && bookingDetails.status === 'completed') {
            if (Notification.permission !== "granted") {
                Notification.requestPermission();
            } else {
                new Notification("Trip Completed! Payment Processing...");
            }
            showPaymentAnimation();
        }
        if (bookingDetails && bookingDetails.status === 'arriving') {
            if (Notification.permission === "granted") {
                new Notification("Driver is Arriving! 🚗");
            }
        }
    }, [bookingDetails?.status]);

    const handleLogout = () => {
        localStorage.removeItem('user');
        localStorage.removeItem('token');
        setUser(null);
        navigate('/login');
    };

    const handleSearch = async () => {
        if (!source || !destination) return;
        setLoading(true);
        try {
            const start = sourceCoords ? { lat: sourceCoords[0], lon: sourceCoords[1] } : await getCoordinates(source);
            const end = destCoords ? { lat: destCoords[0], lon: destCoords[1] } : await getCoordinates(destination);

            const url = `https://router.project-osrm.org/route/v1/driving/${start.lon},${start.lat};${end.lon},${end.lat}?overview=full&geometries=geojson`;
            const osrmRes = await fetch(url);
            const osrmData = await osrmRes.json();

            if (!osrmData.routes || osrmData.routes.length === 0) {
                throw new Error("No driving route found between these locations.");
            }

            const osrmRoute = osrmData.routes[0];
            const dist_km = (osrmRoute.distance / 1000).toFixed(2);
            const duration_mins = Math.max(5, Math.round(osrmRoute.duration / 60));
            const latlngs = osrmRoute.geometry.coordinates.map(c => [c[1], c[0]]);

            const generatedRoutes = [
                {
                    id: "fastest",
                    label: "Fastest 🟢",
                    mode: "car",
                    icon: "🚗",
                    distance: `${dist_km} km`,
                    duration: `${duration_mins} mins`,
                    cost: `₹${Math.round(dist_km * 15 + 50)}`,
                    emissions: "High",
                    path: latlngs
                },
                {
                    id: "cheapest",
                    label: "Cheapest 🟡",
                    mode: "bike",
                    icon: "🏍️",
                    distance: `${dist_km} km`,
                    duration: `${Math.round(duration_mins * 0.9)} mins`,
                    cost: `₹${Math.round(dist_km * 8 + 20)}`,
                    emissions: "Low",
                    path: latlngs
                },
                {
                    id: "premium",
                    label: "Premium 🟣",
                    mode: "suv",
                    icon: "🚙",
                    distance: `${dist_km} km`,
                    duration: `${duration_mins} mins`,
                    cost: `₹${Math.round(dist_km * 25 + 100)}`,
                    emissions: "High",
                    path: latlngs
                }
            ];

            setRoutes(generatedRoutes);
            setSelectedRoute(generatedRoutes[0]);
            setSourceCoords([start.lat, start.lon]);
            setDestCoords([end.lat, end.lon]);
            
            if (onRouteFound) onRouteFound(generatedRoutes[0], [start.lat, start.lon], [end.lat, end.lon]);

        } catch (error) {
            console.error("Error searching:", error);
            showToast(error.message || "Could not calculate route.", "error");
            setSourceCoords(null);
            setDestCoords(null);
            setSelectedRoute(null);
            setRoutes([]);
            if (onRouteFound) onRouteFound(null, null, null);
        }
        setLoading(false);
    };

    const handleViewCabs = async () => {
        // ... (keep handleViewCabs)
        if (showCabs) {
            setShowCabs(false);
            return;
        }
        try {
            const res = await fetch(`${import.meta.env.VITE_API_URL}/api/cabs`);
            const data = await res.json();
            setAvailableCabs(data);
            setShowCabs(true);
        } catch (err) {
            console.error("Error fetching cabs:", err);
        }
    };

    const handleBookCab = async (cabId) => {
        const token = localStorage.getItem('token');
        if (!user || !token) {
            showToast("Please log in to book a cab.", "error");
            return;
        }

        const routeDetails = {
            source: source,
            destination: destination,
            price: selectedRoute.cost,  // Use route cost or cab price? Cab price is more accurate for cab.
            // Actually, the cab object has the price. But selectedRoute has the general estimate.
            // Let's use the cab price if available, but I don't have the specific cab object here easily unless I find it.
            // Ah, availableCabs is in state. I can find it.
            mode: 'car'
        };

        // Find the specific cab to get its price
        const specificCab = availableCabs.find(c => c.id === cabId);
        if (specificCab) {
            routeDetails.price = `$${specificCab.price}`;
        }

        try {
            const res = await fetch(`${import.meta.env.VITE_API_URL}/api/book`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    cab_id: cabId,
                    route_details: routeDetails
                })
            });

            const data = await res.json();
            if (res.ok) {
                showToast("Booking Confirmed! ✅");
                setBookingDetails(data.booking); // Store full details
                setTimeout(() => setBookingMsg(''), 5000);
                setShowCabs(false);
                // Start polling/updates effectively handled by useEffect dependency on bookingDetails
            } else {
                showToast("Booking failed: " + (data.error || "Unknown error"), "error");
            }
        } catch (err) {
            console.error("Error booking:", err);
            showToast("Error connecting to server.", "error");
        }
    };

    const handleFlightSearch = () => {
        const filtered = flights.filter(f =>
            (flightSearch.from === '' || f.from_city.toLowerCase().includes(flightSearch.from.toLowerCase())) &&
            (flightSearch.to === '' || f.to_city.toLowerCase().includes(flightSearch.to.toLowerCase()))
        );
        setFilteredFlights(filtered);
    };

    const handleBusSearch = () => {
        const filtered = busTickets.filter(b =>
            (busSearch.from === '' || b.from_city.toLowerCase().includes(busSearch.from.toLowerCase())) &&
            (busSearch.to === '' || b.to_city.toLowerCase().includes(busSearch.to.toLowerCase()))
        );
        setFilteredBusTickets(filtered);
    };

    const handleBookFlight = async (flightId) => {
        const token = localStorage.getItem('token');
        if (!user || !token) {
            showToast("Please log in to book a flight.", "error");
            return;
        }
        if (!flightSearch.date) {
            showToast("Please select a travel date.", "error");
            return;
        }

        try {
            const res = await fetch(`${import.meta.env.VITE_API_URL}/api/book_flight`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    flight_id: flightId,
                    date: flightSearch.date,
                    passengers: flightSearch.passengers,
                    tripType: flightSearch.tripType
                })
            });
            const data = await res.json();
            if (res.ok) {
                showToast("Flight Booked Successfully! ✈️");
                const selected = flights.find(f => f.id === flightId);
                setConfirmedFlight({
                    ...selected,
                    passengers: flightSearch.passengers,
                    tripType: flightSearch.tripType,
                    travelDate: flightSearch.date,
                    bookingId: data.booking_id,
                    totalPrice: data.total_price || Math.round(selected.price * flightSearch.passengers * (flightSearch.tripType === 'round-trip' ? 1.8 : 1))
                });
                setBookingMsg("Flight Booked! See ticket below.");
                setTimeout(() => setBookingMsg(''), 5000);
            } else {
                showToast(data.error || "Booking failed", "error");
            }
        } catch (err) {
            showToast("Error booking flight", "error");
        }
    };

    const downloadFlightTicket = async () => {
        if (!confirmedFlight) return;

        const ticketElement = document.getElementById("flight-ticket-capture");
        if (!ticketElement) return;

        try {
            showToast("Generating PDF... 📄");

            // Apply high-contrast mode for capture
            ticketElement.classList.add("pdf-mode");

            const canvas = await html2canvas(ticketElement, {
                scale: 3, // Even higher quality for text clarity
                useCORS: true,
                backgroundColor: "#ffffff",
                logging: false,
                windowWidth: ticketElement.scrollWidth,
                windowHeight: ticketElement.scrollHeight
            });

            // Restore original appearance
            ticketElement.classList.remove("pdf-mode");

            const imgData = canvas.toDataURL("image/png");

            const pdf = new jsPDF("p", "mm", "a4");
            const imgWidth = 190;
            const imgHeight = (canvas.height * imgWidth) / canvas.width;

            pdf.addImage(imgData, "PNG", 10, 10, imgWidth, imgHeight);
            pdf.save(`Flight_Ticket_${confirmedFlight.bookingId}.pdf`);
            showToast("PDF Downloaded! ✅");
        } catch (err) {
            console.error("PDF generation error:", err);
            showToast("Failed to generate PDF", "error");
        }
    };

    const handleBookBus = async (busId) => {
        const token = localStorage.getItem('token');
        if (!user || !token) {
            showToast("Please log in to book a bus.", "error");
            return;
        }
        if (!busSearch.date) {
            showToast("Please select a travel date.", "error");
            return;
        }

        try {
            const res = await fetch(`${import.meta.env.VITE_API_URL}/api/book_bus`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    bus_id: busId,
                    date: busSearch.date,
                    passengers: busSearch.passengers
                })
            });
            const data = await res.json();
            if (res.ok) {
                showToast("Bus Ticket Booked! 🚌");
                const selected = busTickets.find(b => b.id === busId);
                setConfirmedBus({
                    ...selected,
                    passengers: busSearch.passengers,
                    travelDate: busSearch.date,
                    bookingId: data.booking_id,
                    totalPrice: data.total_price || (selected.price * busSearch.passengers)
                });
                setBookingMsg("Bus Booked! See ticket below.");
                setTimeout(() => setBookingMsg(''), 5000);
            } else {
                showToast(data.error || "Booking failed", "error");
            }
        } catch (err) {
            showToast("Error booking bus", "error");
        }
    };

    const downloadBusTicket = async () => {
        if (!confirmedBus) return;

        const ticketElement = document.getElementById("bus-ticket-capture");
        if (!ticketElement) return;

        try {
            showToast("Generating PDF... 📄");

            // Apply high-contrast mode for capture
            ticketElement.classList.add("pdf-mode");

            const canvas = await html2canvas(ticketElement, {
                scale: 3,
                useCORS: true,
                backgroundColor: "#ffffff",
                logging: false,
                windowWidth: ticketElement.scrollWidth,
                windowHeight: ticketElement.scrollHeight
            });

            // Restore original appearance
            ticketElement.classList.remove("pdf-mode");

            const imgData = canvas.toDataURL("image/png");

            const pdf = new jsPDF("p", "mm", "a4");
            const imgWidth = 190;
            const imgHeight = (canvas.height * imgWidth) / canvas.width;

            pdf.addImage(imgData, "PNG", 10, 10, imgWidth, imgHeight);
            pdf.save(`Bus_Ticket_${confirmedBus.bookingId}.pdf`);
            showToast("PDF Downloaded! ✅");
        } catch (err) {
            console.error("PDF generation error:", err);
            showToast("Failed to generate PDF", "error");
        }
    };

    const getAddressFromCoords = async (lat, lon) => {
        try {
            const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}`, {
                headers: {
                    "Accept": "application/json",
                    "User-Agent": "SmartTravelPlanner/1.0"
                }
            });
            const data = await res.json();
            if (data && data.display_name) {
                return data.display_name.split(',')[0];
            }
            return null;
        } catch (err) {
            console.error("Reverse geocoding error:", err);
            return null;
        }
    };

    const handleUseLocation = () => {
        if (navigator.geolocation) {
            setLoading(true);
            navigator.geolocation.getCurrentPosition(async (position) => {
                const { latitude, longitude } = position.coords;
                const address = await getAddressFromCoords(latitude, longitude);

                if (address) {
                    setSource(address); // Use first part of address
                    setSourceCoords([latitude, longitude]);
                } else {
                    showToast("Could not get address from location.", "error");
                }
                setLoading(false);
            }, (err) => {
                showToast("Could not get your location.", "error");
                setLoading(false);
            });
        } else {
            showToast("Geolocation is not supported by your browser.", "error");
        }
    };

    const handleMarkerDrag = async (type, latlng) => {
        const { lat, lng } = latlng;
        const address = await getAddressFromCoords(lat, lng);

        if (address) {
            if (type === 'source') {
                setSource(address);
                setSourceCoords([lat, lng]);
            } else {
                setDestination(address);
                setDestCoords([lat, lng]);
            }
        }
    };

    return (
        <>
            {/* Search & Trip Planning Overlay */}
            <div className={`booking-panel-container ${activeService === 'cab' ? 'cab-card' : ''}`}>
                <div className="card-content">
                    {activeService === 'cab' ? (
                        <>
                            <h2 style={{ marginBottom: "20px", fontSize: "2rem", fontWeight: "800", color: "black", letterSpacing: "-0.02em" }}>Get a ride</h2>
                            
                            <div className="for-me-btn">
                                👤 For me ▾
                            </div>

                            <div className="uber-input-wrapper">
                                <div className="uber-icon" style={{ color: "black" }}>○</div>
                                <LocationAutocomplete
                                    value={source}
                                    onChange={setSource}
                                    placeholder="Pickup location"
                                    onLocationSelect={(loc) => setSourceCoords([loc.lat, loc.lon])}
                                    className="custom-input-style"
                                />
                                <button onClick={handleUseLocation} style={{ background: 'none', border: 'none', cursor: 'pointer', opacity: 0.6 }}>📍</button>
                            </div>

                            <div className="uber-input-wrapper">
                                <div className="uber-icon" style={{ color: "black" }}>■</div>
                                <LocationAutocomplete
                                    value={destination}
                                    onChange={setDestination}
                                    placeholder="Dropoff location"
                                    onLocationSelect={(loc) => setDestCoords([loc.lat, loc.lon])}
                                    className="custom-input-style"
                                />
                            </div>

                            <div className="uber-row">
                                <div className="uber-icon">🕒</div>
                                <div className="text">Pickup now</div>
                                <div className="arrow">▼</div>
                            </div>

                            <button onClick={handleSearch} className="uber-search-btn">
                                {loading ? 'Finding rides...' : 'Search'}
                            </button>
                        </>
                    ) : activeService === 'flight' ? (
                        <div className="flight-search">
                            <h2 style={{ marginBottom: '16px', fontSize: '1.25rem' }}>Book a Flight ✈️</h2>

                            <div className="trip-type-selector">
                                <label>
                                    <input
                                        type="radio"
                                        name="trip"
                                        checked={flightSearch.tripType === 'one-way'}
                                        onChange={() => setFlightSearch({ ...flightSearch, tripType: 'one-way' })}
                                    />
                                    <span>One Way</span>
                                </label>
                                <label>
                                    <input
                                        type="radio"
                                        name="trip"
                                        checked={flightSearch.tripType === 'round-trip'}
                                        onChange={() => setFlightSearch({ ...flightSearch, tripType: 'round-trip' })}
                                    />
                                    <span>Round Trip</span>
                                </label>
                            </div>

                            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                <div className="flight-input-row">
                                    <div className="flight-input-group">
                                        <label>From</label>
                                        <LocationAutocomplete
                                            value={flightSearch.from}
                                            onChange={(val) => setFlightSearch({ ...flightSearch, from: val })}
                                            placeholder="City or Airport"
                                            className="flight-field custom-autocomplete-flight"
                                        />
                                    </div>
                                    <div className="flight-input-group">
                                        <label>To</label>
                                        <LocationAutocomplete
                                            value={flightSearch.to}
                                            onChange={(val) => setFlightSearch({ ...flightSearch, to: val })}
                                            placeholder="City or Airport"
                                            className="flight-field custom-autocomplete-flight"
                                        />
                                    </div>
                                    <style>{`
                                        .custom-autocomplete-flight {
                                            background: transparent !important;
                                            border: none !important;
                                            padding: 0 !important;
                                            box-shadow: none !important;
                                        }
                                        .custom-autocomplete-flight:focus {
                                            outline: none !important;
                                            box-shadow: none !important;
                                        }
                                    `}</style>
                                </div>

                                <div className="flight-input-row details">
                                    <div className="flight-input-group">
                                        <label>Departure Date</label>
                                        <input
                                            type="date"
                                            className="flight-field"
                                            value={flightSearch.date}
                                            onChange={(e) => setFlightSearch({ ...flightSearch, date: e.target.value })}
                                        />
                                    </div>
                                    <div className="flight-input-group">
                                        <label>Passengers</label>
                                        <select
                                            className="flight-field"
                                            value={flightSearch.passengers}
                                            onChange={(e) => setFlightSearch({ ...flightSearch, passengers: parseInt(e.target.value) })}
                                        >
                                            {[1, 2, 3, 4, 5, 6].map(n => (
                                                <option key={n} value={n}>{n} {n === 1 ? 'Adult' : 'Adults'}</option>
                                            ))}
                                        </select>
                                    </div>
                                </div>

                                <button className="btn btn-primary" onClick={handleFlightSearch} style={{ width: '100%', marginTop: '10px' }}>
                                    Search Flights
                                </button>

                                <div className="results-scroll" style={{ maxHeight: '400px', overflowY: 'auto', marginTop: '20px', paddingRight: '4px' }}>
                                    {confirmedFlight ? (
                                        <div className="ticket-card" id="flight-ticket-capture">
                                            <div className="ticket-header">
                                                <h2>Flight Ticket</h2>
                                                <div className="ticket-status-stamp">Confirmed</div>
                                            </div>
                                            <div className="ticket-body">
                                                <div className="ticket-info-group">
                                                    <label>Airline</label>
                                                    <span>{confirmedFlight.airline}</span>
                                                </div>
                                                <div className="ticket-info-group">
                                                    <label>Booking ID</label>
                                                    <span>#{confirmedFlight.bookingId}</span>
                                                </div>
                                                <div className="ticket-info-group">
                                                    <label>From</label>
                                                    <span>{confirmedFlight.from_city}</span>
                                                </div>
                                                <div className="ticket-info-group">
                                                    <label>To</label>
                                                    <span>{confirmedFlight.to_city}</span>
                                                </div>
                                                <div className="ticket-info-group">
                                                    <label>Date</label>
                                                    <span>{confirmedFlight.travelDate}</span>
                                                </div>
                                                <div className="ticket-info-group">
                                                    <label>Passengers</label>
                                                    <span>{confirmedFlight.passengers} Adult(s)</span>
                                                </div>
                                                <div className="ticket-info-group">
                                                    <label>Trip Type</label>
                                                    <span style={{ textTransform: 'capitalize' }}>{confirmedFlight.tripType}</span>
                                                </div>
                                                <div className="ticket-info-group">
                                                    <label>Total Price</label>
                                                    <h3 style={{ color: "#00c853", fontSize: '1.5rem', fontWeight: '900', margin: '5px 0' }}>
                                                        ₹ {confirmedFlight.totalPrice || (confirmedFlight.price * confirmedFlight.passengers * (confirmedFlight.tripType === 'round-trip' ? 1.8 : 1))}
                                                    </h3>
                                                    {confirmedFlight.passengers > 1 && (
                                                        <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: '600' }}>
                                                            Breakdown: ₹{confirmedFlight.price} x {confirmedFlight.passengers} {confirmedFlight.tripType === 'round-trip' ? '(Round Trip Discount Applied)' : ''}
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                            <button className="download-ticket-btn" onClick={downloadFlightTicket}>
                                                <span>📄</span> Download Ticket (PDF)
                                            </button>
                                            <button
                                                onClick={() => setConfirmedFlight(null)}
                                                style={{ width: '100%', marginTop: '10px', fontSize: '0.8rem', color: '#64748b', cursor: 'pointer' }}
                                            >
                                                Back to search
                                            </button>
                                        </div>
                                    ) : filteredFlights.length > 0 ? filteredFlights.map(f => (
                                        <div key={f.id} className="flight-card">
                                            <div className="airline-info">
                                                <img src={f.image || 'https://images.unsplash.com/photo-1436491865332-7a61a109c0f2?w=50'} alt={f.airline} className="airline-logo" />
                                                <div className="flight-times">
                                                    <div style={{ fontWeight: '800', fontSize: '1.1rem' }}>{f.airline}</div>
                                                    <div style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
                                                        {new Date(f.departure_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} ➔ {new Date(f.arrival_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="flight-duration">
                                                <span style={{ display: 'block' }}>Direct</span>
                                                <span style={{ fontSize: '0.7rem' }}>2h 15m</span>
                                            </div>

                                            <div className="flight-price-section">
                                                <div className="flight-price">
                                                    ₹{Math.round(f.price * flightSearch.passengers * (flightSearch.tripType === 'round-trip' ? 1.8 : 1))}
                                                </div>
                                                <button onClick={() => handleBookFlight(f.id)} className="book-btn-flight">Book Now</button>
                                            </div>
                                        </div>
                                    )) : (
                                        <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '40px 20px', background: 'rgba(0,0,0,0.1)', borderRadius: '12px' }}>
                                            <span style={{ fontSize: '2rem', display: 'block', marginBottom: '10px' }}>🕵️‍♂️</span>
                                            No flights found for this route.
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div className="bus-search">
                            <h2 style={{ marginBottom: '16px', fontSize: '1.25rem' }}>Book a Bus 🚌</h2>

                            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                <div className="flight-input-row">
                                    <div className="flight-input-group">
                                        <label>From</label>
                                        <LocationAutocomplete
                                            value={busSearch.from}
                                            onChange={(val) => setBusSearch({ ...busSearch, from: val })}
                                            placeholder="From City"
                                            className="flight-field custom-autocomplete-flight"
                                        />
                                    </div>
                                    <div className="flight-input-group">
                                        <label>To</label>
                                        <LocationAutocomplete
                                            value={busSearch.to}
                                            onChange={(val) => setBusSearch({ ...busSearch, to: val })}
                                            placeholder="To City"
                                            className="flight-field custom-autocomplete-flight"
                                        />
                                    </div>
                                </div>

                                <div className="flight-input-row details">
                                    <div className="flight-input-group">
                                        <label>Travel Date</label>
                                        <input
                                            type="date"
                                            className="flight-field"
                                            value={busSearch.date}
                                            onChange={(e) => setBusSearch({ ...busSearch, date: e.target.value })}
                                        />
                                    </div>
                                    <div className="flight-input-group">
                                        <label>Seats</label>
                                        <select
                                            className="flight-field"
                                            value={busSearch.passengers}
                                            onChange={(e) => setBusSearch({ ...busSearch, passengers: parseInt(e.target.value) })}
                                        >
                                            {[1, 2, 3, 4, 5, 6].map(n => (
                                                <option key={n} value={n}>{n} {n === 1 ? 'Seat' : 'Seats'}</option>
                                            ))}
                                        </select>
                                    </div>
                                </div>

                                <button className="btn btn-primary" onClick={handleBusSearch} style={{ width: '100%', marginTop: '10px' }}>
                                    Search Bus
                                </button>

                                <div className="results-scroll" style={{ maxHeight: '400px', overflowY: 'auto', marginTop: '20px', paddingRight: '4px' }}>
                                    {confirmedBus ? (
                                        <div className="ticket-card" id="bus-ticket-capture">
                                            <div className="ticket-header">
                                                <h2>Bus Ticket</h2>
                                                <div className="ticket-status-stamp">Confirmed</div>
                                            </div>
                                            <div className="ticket-body">
                                                <div className="ticket-info-group">
                                                    <label>Operator</label>
                                                    <span>{confirmedBus.operator}</span>
                                                </div>
                                                <div className="ticket-info-group">
                                                    <label>Booking ID</label>
                                                    <span>#{confirmedBus.bookingId}</span>
                                                </div>
                                                <div className="ticket-info-group">
                                                    <label>From</label>
                                                    <span>{confirmedBus.from_city}</span>
                                                </div>
                                                <div className="ticket-info-group">
                                                    <label>To</label>
                                                    <span>{confirmedBus.to_city}</span>
                                                </div>
                                                <div className="ticket-info-group">
                                                    <label>Date</label>
                                                    <span>{confirmedBus.travelDate}</span>
                                                </div>
                                                <div className="ticket-info-group">
                                                    <label>Passengers</label>
                                                    <span>{confirmedBus.passengers} Seat(s)</span>
                                                </div>
                                                <div className="ticket-info-group">
                                                    <label>Bus Type</label>
                                                    <span>{confirmedBus.type}</span>
                                                </div>
                                                <div className="ticket-info-group">
                                                    <label>Total Price</label>
                                                    <h3 style={{ color: "#00c853", fontSize: '1.5rem', fontWeight: '900', margin: '5px 0' }}>
                                                        ₹ {confirmedBus.totalPrice}
                                                    </h3>
                                                    {confirmedBus.passengers > 1 && (
                                                        <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: '600' }}>
                                                            Breakdown: ₹{confirmedBus.price} x {confirmedBus.passengers}
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                            <button className="download-ticket-btn" onClick={() => downloadBusTicket()}>
                                                <span>📄</span> Download Ticket (PDF)
                                            </button>
                                            <button
                                                onClick={() => setConfirmedBus(null)}
                                                style={{ width: '100%', marginTop: '10px', fontSize: '0.8rem', color: '#64748b', cursor: 'pointer' }}
                                            >
                                                Back to search
                                            </button>
                                        </div>
                                    ) : filteredBusTickets.length > 0 ? filteredBusTickets.map(b => (
                                        <div key={b.id} className="flight-card">
                                            <div className="airline-info">
                                                <img src={b.image || 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?w=50'} alt={b.operator} className="airline-logo" />
                                                <div className="flight-times">
                                                    <div style={{ fontWeight: '800', fontSize: '1.1rem' }}>{b.operator}</div>
                                                    <div style={{ fontSize: '0.8rem', color: '#94a3b8' }}>{b.type}</div>
                                                </div>
                                            </div>

                                            <div className="flight-duration">
                                                <span style={{ display: 'block' }}>Rating</span>
                                                <span style={{ fontSize: '0.7rem', color: '#fbbf24' }}>★ 4.5</span>
                                            </div>

                                            <div className="flight-price-section">
                                                <div className="flight-price">₹{b.price * busSearch.passengers}</div>
                                                <button onClick={() => handleBookBus(b.id)} className="book-btn-flight">Book Now</button>
                                            </div>
                                        </div>
                                    )) : (
                                        <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '40px 20px', background: 'rgba(0,0,0,0.1)', borderRadius: '12px' }}>
                                            <span style={{ fontSize: '2rem', display: 'block', marginBottom: '10px' }}>🚌</span>
                                            No buses found for this route.
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {selectedRoute && (
                        <div className="card" style={{ backdropFilter: 'blur(12px)', backgroundColor: 'rgba(30, 41, 59, 0.9)', marginBottom: '16px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                                <span style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>Distance: <b style={{ color: 'white' }}>{selectedRoute.distance}</b></span>
                                <span style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>Duration: <b style={{ color: 'white' }}>{selectedRoute.duration}</b></span>
                            </div>

                            <h3 style={{ fontSize: '1rem', marginBottom: '8px' }}>Transport Options</h3>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                {routes.map((route) => (
                                    <div
                                        key={route.id}
                                        onClick={() => setSelectedRoute(route)}
                                        style={{
                                            padding: '12px',
                                            borderRadius: 'var(--radius-sm)',
                                            background: selectedRoute.id === route.id ? 'rgba(56, 189, 248, 0.2)' : 'rgba(255,255,255,0.05)',
                                            border: selectedRoute.id === route.id ? '1px solid #38bdf8' : '1px solid transparent',
                                            marginBottom: '8px',
                                            cursor: 'pointer',
                                            transition: 'all 0.2s',
                                            display: 'flex',
                                            flexDirection: 'column'
                                        }}
                                    >
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                <span style={{ fontSize: '1.25rem' }}>{route.icon}</span>
                                                <div style={{ display: 'flex', flexDirection: 'column' }}>
                                                    <span style={{ fontWeight: 'bold' }}>{route.label}</span>
                                                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{route.duration}</span>
                                                </div>
                                            </div>
                                            <div>
                                                <span style={{ display: 'block', textAlign: 'right', fontWeight: 'bold' }}>{route.cost}</span>
                                                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{route.distance}</span>
                                            </div>
                                        </div>

                                        {route.mode === 'car' && selectedRoute.id === route.id && (
                                            <div style={{ marginTop: '8px', width: '100%' }}>
                                                <button
                                                    onClick={(e) => { e.stopPropagation(); handleViewCabs(); }}
                                                    className="btn"
                                                    style={{ width: '100%', fontSize: '0.8rem', padding: '6px', background: 'rgba(56, 189, 248, 0.2)', color: '#38bdf8' }}
                                                >
                                                    {showCabs ? 'Hide Cabs' : 'View Available Cabs'}
                                                </button>

                                                {/* Cabs List Inside Card */}
                                                {showCabs && (
                                                    <div style={{ background: 'rgba(15, 23, 42, 0.95)', padding: '12px', borderRadius: '8px', marginTop: '8px', border: '1px solid #334155' }}>
                                                        <h4 style={{ fontSize: '0.9rem', marginBottom: '8px', color: '#e2e8f0' }}>Nearby Cabs</h4>
                                                        {availableCabs && availableCabs.length > 0 ? (
                                                            availableCabs.map(cab => (
                                                                <div key={cab.id} style={{ borderBottom: '1px solid #334155', padding: '8px 0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                                    <div>
                                                                        <div style={{ fontWeight: 'bold', fontSize: '0.9rem' }}>{cab.model}</div>
                                                                        <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>{cab.driver} • ⭐{cab.rating}</div>
                                                                    </div>
                                                                    <div style={{ textAlign: 'right' }}>
                                                                        <div style={{ fontWeight: 'bold', color: '#38bdf8' }}>${cab.price}</div>
                                                                        <button
                                                                            onClick={(e) => { e.stopPropagation(); handleBookCab(cab.id); }}
                                                                            style={{ background: '#22c55e', border: 'none', borderRadius: '4px', color: 'white', padding: '4px 8px', fontSize: '0.75rem', cursor: 'pointer', marginTop: '4px' }}
                                                                        >
                                                                            Book
                                                                        </button>
                                                                    </div>
                                                                </div>
                                                            ))
                                                        ) : (
                                                            <div style={{ fontSize: '0.8rem', color: '#94a3b8', textAlign: 'center' }}>No cabs found nearby.</div>
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                ))}

                                {bookingMsg && (
                                    <div className="success-message-animate" style={{ marginTop: '12px', padding: '12px', background: 'rgba(34, 197, 94, 0.2)', color: '#4ade80', borderRadius: '8px', textAlign: 'center', border: '1px solid #22c55e', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                        <div>{bookingMsg}</div>
                                        {bookingMsg.includes("Cancelled") && (
                                            <button
                                                onClick={() => {
                                                    setBookingMsg('');
                                                    setSource('');
                                                    setDestination('');
                                                    setRoutes([]);
                                                    setSelectedRoute(null);
                                                }}
                                                style={{ background: '#22c55e', color: 'white', border: 'none', padding: '8px', borderRadius: '4px', fontSize: '0.8rem', fontWeight: 'bold' }}
                                            >
                                                Book New Ride
                                            </button>
                                        )}
                                    </div>
                                )}

                                {/* Uber Style Booking Card */}
                                {bookingDetails && (
                                    <div className={`uber-card ${isCancelling ? 'fade-out' : ''}`}>
                                        <div className="uber-header">
                                            <h2>Ride Detail</h2>
                                            <span className={`status ${bookingDetails.status}`}>
                                                {bookingDetails.status.replace("_", " ")}
                                            </span>
                                        </div>

                                        <div className="driver-section">
                                            <h3>{bookingDetails.cab?.driver || "Driver"}</h3>
                                            <p style={{ color: '#94a3b8' }}>{bookingDetails.cab?.model || "Car"}</p>
                                            <p style={{ color: '#fbbf24' }}>⭐ {bookingDetails.cab?.rating || "5.0"}</p>
                                        </div>

                                        <div className="trip-info">
                                            <p><strong>Ref ID:</strong> #{bookingDetails.booking_id}</p>
                                            <p><strong>Time:</strong> {new Date(bookingDetails.timestamp).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</p>
                                            <p><strong>From:</strong> {bookingDetails.source}</p>
                                            <p><strong>To:</strong> {bookingDetails.destination}</p>
                                            <p><strong>Price:</strong> <span style={{ color: '#34d399', fontWeight: 'bold' }}>{bookingDetails.total_price}</span></p>
                                            <p><strong>ETA:</strong> {bookingDetails.cab?.eta || "Unknown"}</p>
                                        </div>

                                        <div className="progress-line">
                                            <div
                                                id="progressBar"
                                                style={{
                                                    width: bookingDetails.status === 'confirmed' ? '25%' :
                                                        bookingDetails.status === 'arriving' ? '50%' :
                                                            bookingDetails.status === 'on_trip' ? '75%' :
                                                                bookingDetails.status === 'completed' ? '100%' : '0%'
                                                }}
                                            ></div>
                                        </div>

                                        {bookingDetails.status !== 'completed' && bookingDetails.status !== 'cancelled' && (
                                            <div style={{ marginTop: '20px', display: 'flex', gap: '8px', flexDirection: 'column' }}>
                                                <div style={{ display: 'flex', gap: '8px' }}>
                                                    <button
                                                        onClick={handleCallDriver}
                                                        style={{ flex: 1, padding: '10px', background: '#3b82f6', color: 'white', borderRadius: '8px', border: 'none' }}
                                                    >
                                                        📞 Call
                                                    </button>
                                                    <button
                                                        onClick={() => setShowChat(!showChat)}
                                                        style={{ flex: 1, padding: '10px', background: '#8b5cf6', color: 'white', borderRadius: '8px', border: 'none' }}
                                                    >
                                                        💬 Chat
                                                    </button>
                                                </div>

                                                <button
                                                    onClick={handleCancelRide}
                                                    style={{ width: '100%', padding: '10px', background: 'rgba(239, 68, 68, 0.2)', color: '#ef4444', borderRadius: '8px', border: '1px solid #ef4444' }}
                                                >
                                                    ❌ Cancel Ride
                                                </button>
                                            </div>
                                        )}

                                        {/* Chat Interface */}
                                        {showChat && (
                                            <div style={{ marginTop: '12px', background: 'rgba(0,0,0,0.3)', padding: '8px', borderRadius: '8px' }}>
                                                <div id="chatBox" style={{ height: '100px', overflowY: 'auto', marginBottom: '8px', fontSize: '0.8rem', color: '#e2e8f0', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                                    {chatMessages.map((msg, idx) => (
                                                        <div key={idx} style={{ textAlign: msg.sender === user?.username ? 'right' : 'left' }}>
                                                            <span style={{ background: msg.sender === user?.username ? '#3b82f6' : '#475569', padding: '4px 8px', borderRadius: '12px', display: 'inline-block' }}>
                                                                {msg.message}
                                                            </span>
                                                        </div>
                                                    ))}
                                                    {chatMessages.length === 0 && <span style={{ color: '#64748b' }}>No messages yet.</span>}
                                                </div>
                                                <div style={{ display: 'flex', gap: '4px' }}>
                                                    <input
                                                        type="text"
                                                        value={chatInput}
                                                        onChange={(e) => setChatInput(e.target.value)}
                                                        placeholder="Message driver..."
                                                        style={{ flex: 1, padding: '6px', borderRadius: '4px', border: 'none', background: '#334155', color: 'white', fontSize: '0.8rem' }}
                                                    />
                                                    <button onClick={handleSendMessage} style={{ background: '#22c55e', border: 'none', borderRadius: '4px', padding: '0 8px' }}>➤</button>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>
                                )}
            </div>

            {/* Toast Notification */}
            {toast.show && (
                <div className={`toast toast-${toast.type}`}>
                    {toast.message}
                </div>
            )}
        </>
    );
}

export default BookingPanel;

