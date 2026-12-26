import { lazy, Suspense } from "react";
import { Routes, Route } from "react-router-dom";
import { Layout } from "@/components/Layout";
import Index from "@/pages/Index";

const ApartmentsPage = lazy(() => import("@/pages/Apartments"));
const ApartmentDetail = lazy(() => import("@/pages/ApartmentDetail"));
const GalleryPage = lazy(() => import("@/pages/Gallery"));
const LocationsPage = lazy(() => import("@/pages/Locations"));
const ContactPage = lazy(() => import("@/pages/Contact"));
const CheckoutPage = lazy(() => import("@/pages/Checkout"));
const BookingStatusPage = lazy(() => import("@/pages/BookingStatus"));
const AdminBookingsPage = lazy(() => import("@/pages/AdminBookings"));
const NotFound = lazy(() => import("@/pages/NotFound"));

const Fallback = () => <div className="container-luxe py-20 text-center text-muted-foreground">Loading…</div>;

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Index />} />
        <Route
          path="apartments"
          element={<Suspense fallback={<Fallback />}><ApartmentsPage /></Suspense>}
        />
        <Route
          path="apartments/:id"
          element={<Suspense fallback={<Fallback />}><ApartmentDetail /></Suspense>}
        />
        <Route
          path="gallery"
          element={<Suspense fallback={<Fallback />}><GalleryPage /></Suspense>}
        />
        <Route
          path="locations"
          element={<Suspense fallback={<Fallback />}><LocationsPage /></Suspense>}
        />
        <Route
          path="contact"
          element={<Suspense fallback={<Fallback />}><ContactPage /></Suspense>}
        />
        <Route
          path="checkout"
          element={<Suspense fallback={<Fallback />}><CheckoutPage /></Suspense>}
        />
        <Route
          path="checkout/:apartmentId"
          element={<Suspense fallback={<Fallback />}><CheckoutPage /></Suspense>}
        />
        <Route
          path="booking/:id"
          element={<Suspense fallback={<Fallback />}><BookingStatusPage /></Suspense>}
        />
        <Route
          path="admin"
          element={<Suspense fallback={<Fallback />}><AdminBookingsPage /></Suspense>}
        />
        <Route
          path="*"
          element={<Suspense fallback={<Fallback />}><NotFound /></Suspense>}
        />
      </Route>
    </Routes>
  );
}
