import React from 'react';
import { Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { LanguageProvider } from './context/LanguageContext';
import { ToastProvider } from './context/ToastContext';
import { MainLayout } from './layouts/MainLayout';
import { ProtectedRoute } from './routes/ProtectedRoute';
import { HomePage } from './pages/HomePage';
import { ServicesPage } from './pages/ServicesPage';
import { ProviderProfilePage } from './pages/ProviderProfilePage';
import { AiAssistantPage } from './pages/AiAssistantPage';
import {
  ForgotPasswordPage,
  LoginPage,
  RegisterPage,
  ResetPasswordPage,
  VerifyEmailPage,
} from './pages/AuthPages';
import { ProviderRegisterPage } from './pages/ProviderRegisterPage';
import { CustomerDashboardPage } from './pages/CustomerDashboardPage';
import { ProviderDashboardPage } from './pages/ProviderDashboardPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { ContactPage, HowItWorksPage, PolicyPage } from './pages/InfoPages';

const App: React.FC = () => {
  return (
    <ToastProvider>
      <LanguageProvider>
        <AuthProvider>
          <MainLayout>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/services" element={<ServicesPage />} />
              <Route path="/services/:slug" element={<ServicesPage />} />
              <Route path="/providers/:id" element={<ProviderProfilePage />} />
              <Route path="/ai-assistant" element={<AiAssistantPage />} />

              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
              <Route path="/verify-email" element={<VerifyEmailPage />} />
              <Route path="/become-provider" element={<ProviderRegisterPage />} />

              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute allowedRoles={['customer']}>
                    <CustomerDashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/provider/dashboard"
                element={
                  <ProtectedRoute allowedRoles={['provider']}>
                    <ProviderDashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <AdminDashboardPage />
                  </ProtectedRoute>
                }
              />

              <Route path="/how-it-works" element={<HowItWorksPage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route
                path="/about"
                element={
                  <PolicyPage
                    title="About Local Connect"
                    sections={[
                      {
                        heading: 'Our Mission',
                        body: 'Local Connect empowers households in Bhopal and Indian tier-2/tier-3 cities to discover and hire trusted local professionals—electricians, plumbers, tutors, cleaners, appliance technicians, and more—with transparent pricing and verified reviews.',
                      },
                      {
                        heading: 'Empowering Local Talent',
                        body: 'Every service provider on Local Connect goes through admin verification before appearing to customers, building trust for households and steady digital income for independent pros.',
                      },
                    ]}
                  />
                }
              />
              <Route
                path="/privacy-policy"
                element={
                  <PolicyPage
                    title="Privacy Policy"
                    sections={[
                      {
                        heading: 'Data Protection',
                        body: 'We collect only the information needed to fulfill service bookings, verify provider identities, and process payments securely. Customer street addresses are shared solely with the assigned provider for an active booking.',
                      },
                      {
                        heading: 'Payment Security',
                        body: 'Local Connect never stores card numbers, CVVs, or UPI PINs. All payments are processed through PCI-compliant payment gateways with server-side signature verification.',
                      },
                    ]}
                  />
                }
              />
              <Route
                path="/terms"
                element={
                  <PolicyPage
                    title="Terms & Conditions"
                    sections={[
                      {
                        heading: 'Marketplace Role',
                        body: 'Local Connect facilitates discovery, scheduling, and secure payments between customers and independent verified service providers.',
                      },
                      {
                        heading: 'Bookings & Cancellations',
                        body: 'Customers may cancel pending or confirmed bookings prior to job start from their dashboard. Abuse or fraudulent reviews are subject to account suspension.',
                      },
                    ]}
                  />
                }
              />
              <Route
                path="/refund-policy"
                element={
                  <PolicyPage
                    title="Refund Policy"
                    sections={[
                      {
                        heading: 'Eligible Refunds',
                        body: 'Prepaid bookings cancelled before service start or rejected by a provider are eligible for full refund back to the original payment method within 5–7 business days.',
                      },
                    ]}
                  />
                }
              />
            </Routes>
          </MainLayout>
        </AuthProvider>
      </LanguageProvider>
    </ToastProvider>
  );
};

export default App;
