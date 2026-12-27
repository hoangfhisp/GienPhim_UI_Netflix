import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { PATHS, getPath } from '@/utils/lang';
import MainLayout from '@/components/MainLayout/MainLayout';

const HomePage = lazy(() => import('@/pages/HomePage'));
const SeriesPage = lazy(() => import('@/pages/SeriesPage'));
const MoviesPage = lazy(() => import('@/pages/MoviesPage'));
const NewReleasesPage = lazy(() => import('@/pages/NewReleasesPage'));
const AnimationPage = lazy(() => import('@/pages/AnimationPage'));
const VietnameseMoviesPage = lazy(() => import('@/pages/VietnameseMoviesPage'));
const BrowsePage = lazy(() => import('@/pages/BrowsePage'));
const MovieDetailPage = lazy(() => import('@/pages/MovieDetailPage'));
const WatchPage = lazy(() => import('@/pages/WatchPage'));
const AboutPage = lazy(() => import('@/pages/AboutPage'));
const TermsPage = lazy(() => import('@/pages/TermsPage'));
const PolicyPage = lazy(() => import('@/pages/PolicyPage'));
const FaqPage = lazy(() => import('@/pages/FaqPage'));
const ContactPage = lazy(() => import('@/pages/ContactPage'));
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage'));
const SupportLayout = lazy(() => import('@/components/SupportLayout/SupportLayout'));
const AuthPage = lazy(() => import('@/pages/AuthPage'));
const ProfilesPage = lazy(() => import('@/pages/ProfilesPage'));
const MyListHistoryPage = lazy(() => import('@/pages/MyListHistoryPage'));
const ModeratorPage = lazy(() => import('@/pages/ModeratorPage'));
const MyTicketsPage = lazy(() => import('@/pages/MyTicketsPage'));

const renderDualRoute = (pathKey, element, suffix = '') => {
  const routes = [<Route key={`${pathKey}-en`} path={PATHS[pathKey].en + suffix} element={element} />];
  if (PATHS[pathKey].vi !== PATHS[pathKey].en) {
    routes.push(<Route key={`${pathKey}-vi`} path={PATHS[pathKey].vi + suffix} element={element} />);
  }
  return routes;
};

const RouteFallback = () => <div style={{ minHeight: '100vh', background: 'var(--bg-dark)' }} />;

export default function AppRoutes() {
  return (
    <Suspense fallback={<RouteFallback />}>
      <Routes>
      <Route path="/" element={<Navigate to={getPath('home')} replace />} />
      {renderDualRoute('login', <AuthPage initialView="LOGIN" />)}
      {renderDualRoute('register', <AuthPage initialView="REGISTER" />)}
      {renderDualRoute('forgotPassword', <AuthPage initialView="FORGOT_PASSWORD" />)}
      {renderDualRoute('verifyOtp', <AuthPage initialView="VERIFY_OTP" />)}
      {renderDualRoute('resetPassword', <AuthPage initialView="RESET_PASSWORD" />)}
      {renderDualRoute('profiles', <ProfilesPage />)}
      {renderDualRoute('moderator', <ModeratorPage />)}


      <Route element={<MainLayout />}>
        {/* Main curated pages */}
        {renderDualRoute('home', <HomePage />)}
        {renderDualRoute('series', <SeriesPage />)}
        {renderDualRoute('movies', <MoviesPage />)}
        {renderDualRoute('newReleases', <NewReleasesPage />)}
        {renderDualRoute('animation', <AnimationPage />)}

        {/* Vietnam landing page (special, no pagination) */}
        {renderDualRoute('countryVietnam', <VietnameseMoviesPage />)}

        {/* Browse pages – có pagination */}
        {renderDualRoute('search', <BrowsePage type="search" />)}
        {renderDualRoute('list', <BrowsePage type="list" />, "/:slug")}
        {renderDualRoute('category', <BrowsePage type="category" />, "/:slug")}
        {renderDualRoute('country', <BrowsePage type="country" />, "/:slug")}
        {renderDualRoute('year', <BrowsePage type="year" />, "/:slug")}

        {/* Chi tiết phim */}
        {renderDualRoute('movie', <MovieDetailPage />, "/:slug")}

        {/* Static Pages wrapped in SupportLayout */}
        <Route element={<SupportLayout />}>
          {renderDualRoute('about', <AboutPage />)}
          {renderDualRoute('privacy', <PolicyPage />)}
          {renderDualRoute('terms', <TermsPage />)}
          {renderDualRoute('faq', <FaqPage />)}
          {renderDualRoute('contact', <ContactPage />)}
        </Route>

        {renderDualRoute('myList', <MyListHistoryPage />)}
        {renderDualRoute('myTickets', <MyTicketsPage />)}

      </Route>

      {/* 404 Catch-all inside MainLayout */}
      <Route path="*" element={<NotFoundPage />} />

      {/* Xem phim – có header riêng, không dùng MainLayout */}
      {renderDualRoute('watch', <WatchPage />, "/:slug")}
      </Routes>
    </Suspense>
  );
}
