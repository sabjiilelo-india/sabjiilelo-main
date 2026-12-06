import { lazy, Suspense, type ReactNode } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { can, type Permission, type Role } from '@sabjiilelo/shared';
import { homeFor, useAuth } from './lib/auth';
import { PageLoader } from './components/ui';
import { ShopLayout } from './layouts/ShopLayout';
import { DashboardLayout } from './layouts/DashboardLayout';

// Each portal is its own chunk so shoppers never download staff screens.
const Shop = lazy(() => import('./features/shop'));
const Auth = lazy(() => import('./features/auth'));
const SuperAdmin = lazy(() => import('./features/superadmin'));
const Admin = lazy(() => import('./features/admin'));
const Ops = lazy(() => import('./features/ops'));
const Supply = lazy(() => import('./features/supply'));
const Accounts = lazy(() => import('./features/accounts'));
const Delivery = lazy(() => import('./features/delivery'));
const VendorPortal = lazy(() => import('./features/vendor'));
const StaffAccount = lazy(() => import('./features/staff'));

const CUSTOMER_ONLY = (el: ReactNode) => <RequireRole roles={['CUSTOMER']}>{el}</RequireRole>;

const STAFF: Role[] = ['ADMIN', 'MANAGER', 'ACCOUNTANT', 'HR', 'DELIVERY', 'VENDOR'];

function RequireRole({ roles, children, loginPath = '/login' }: { roles: Role[]; children: ReactNode; loginPath?: string }) {
  const { status, user } = useAuth();
  const loc = useLocation();
  if (status === 'loading') return <PageLoader />;
  if (!user) return <Navigate to={`${loginPath}?next=${encodeURIComponent(loc.pathname + loc.search)}`} replace />;
  if (!roles.includes(user.role)) return <Navigate to={homeFor(user.role)} replace />;
  return <>{children}</>;
}

/** Blocks a dashboard page the signed-in staff role has no permission for (the API would 403 anyway). */
function RequirePerm({ perm, children }: { perm: Permission; children: ReactNode }) {
  const { user } = useAuth();
  if (!can(user?.role, perm)) return <Navigate to={homeFor(user!.role)} replace />;
  return <>{children}</>;
}
const P = (perm: Permission, el: ReactNode) => <RequirePerm perm={perm}>{el}</RequirePerm>;

/** Staff landing: admins and managers get the dashboard, others their main screen. */
function DashboardIndex() {
  const { user } = useAuth();
  if (user?.role === 'ADMIN' || user?.role === 'MANAGER') return <Admin page="dashboard" />;
  return <Navigate to={homeFor(user!.role)} replace />;
}

export function App() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route path="/login" element={<Auth page="otp" />} />
        <Route path="/admin" element={<Auth page="superadmin" />} />

        <Route
          path="/admin/*"
          element={
            <RequireRole roles={['SUPERADMIN']} loginPath="/admin">
              <DashboardLayout />
            </RequireRole>
          }
        >
          <Route path="overview" element={<SuperAdmin page="overview" />} />
          <Route path="areas" element={<SuperAdmin page="areas" />} />
          <Route path="admins" element={<SuperAdmin page="admins" />} />
          <Route path="profile" element={<StaffAccount page="profile" />} />
          <Route path="help" element={<StaffAccount page="help" />} />
          <Route path="terms" element={<StaffAccount page="terms" />} />
          <Route path="privacy" element={<StaffAccount page="privacy" />} />
          <Route path="*" element={<Navigate to="/admin/overview" replace />} />
        </Route>

        <Route
          path="/dashboard/*"
          element={
            <RequireRole roles={STAFF}>
              <DashboardLayout />
            </RequireRole>
          }
        >
          <Route index element={<DashboardIndex />} />
          <Route path="orders" element={P('viewOrders', <Ops page="orders" />)} />
          <Route path="orders/:id" element={P('viewOrders', <Ops page="order" />)} />
          <Route path="picklist" element={P('operateOrders', <Ops page="picklist" />)} />
          <Route path="dispatch" element={P('operateOrders', <Ops page="dispatch" />)} />
          <Route path="pos" element={P('pos', <Ops page="pos" />)} />
          <Route path="stock" element={P('managePriceStock', <Admin page="stock" />)} />
          <Route path="prices" element={P('managePriceStock', <Admin page="prices" />)} />
          <Route path="catalog" element={P('manageCatalog', <Admin page="catalog" />)} />
          <Route path="catalog/new" element={P('manageCatalog', <Admin page="item" />)} />
          <Route path="catalog/:id" element={P('manageCatalog', <Admin page="item" />)} />
          <Route path="categories" element={P('manageCatalog', <Admin page="categories" />)} />
          <Route path="slots" element={P('manageSlots', <Admin page="slots" />)} />
          <Route path="coupons" element={P('manageCoupons', <Admin page="coupons" />)} />
          <Route path="banners" element={P('manageBanners', <Admin page="banners" />)} />
          <Route path="staff" element={P('manageStaff', <Admin page="staff" />)} />
          <Route path="settings" element={P('manageAreaSettings', <Admin page="settings" />)} />
          <Route path="feedback" element={P('viewFeedback', <Admin page="feedback" />)} />
          <Route path="hr" element={P('hr', <Admin page="hr" />)} />
          <Route path="supply/demand" element={P('supply', <Supply page="demand" />)} />
          <Route path="supply/pos" element={P('supply', <Supply page="pos" />)} />
          <Route path="supply/pos/:id" element={P('supply', <Supply page="po" />)} />
          <Route path="accounts/cod" element={P('accounts', <Accounts page="cod" />)} />
          <Route path="accounts/vendors" element={P('accounts', <Accounts page="vendors" />)} />
          <Route path="accounts/refunds" element={P('accounts', <Accounts page="refunds" />)} />
          <Route path="accounts/issues" element={P('accounts', <Accounts page="issues" />)} />
          <Route path="reports" element={P('reports', <Accounts page="reports" />)} />
          <Route path="deliveries" element={P('deliver', <Delivery page="list" />)} />
          <Route path="deliveries/:id" element={P('deliver', <Delivery page="order" />)} />
          <Route path="vendor/orders" element={P('vendorPortal', <VendorPortal page="orders" />)} />
          <Route path="vendor/orders/:id" element={P('vendorPortal', <VendorPortal page="order" />)} />
          <Route path="vendor/rates" element={P('vendorPortal', <VendorPortal page="rates" />)} />
          <Route path="vendor/ledger" element={P('vendorPortal', <VendorPortal page="ledger" />)} />
          <Route path="notifications" element={<Shop page="staff-notifications" />} />
          <Route path="profile" element={<StaffAccount page="profile" />} />
          <Route path="help" element={<StaffAccount page="help" />} />
          <Route path="terms" element={<StaffAccount page="terms" />} />
          <Route path="privacy" element={<StaffAccount page="privacy" />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Route>

        <Route path="/" element={<ShopLayout />}>
          <Route index element={<Shop page="home" />} />
          <Route path="category/:id" element={<Shop page="category" />} />
          <Route path="search" element={<Shop page="search" />} />
          <Route path="item/:id" element={<Shop page="item" />} />
          <Route path="cart" element={<Shop page="cart" />} />
          <Route
            path="checkout"
            element={
              <RequireRole roles={['CUSTOMER']}>
                <Shop page="checkout" />
              </RequireRole>
            }
          />
          <Route
            path="orders"
            element={
              <RequireRole roles={['CUSTOMER']}>
                <Shop page="orders" />
              </RequireRole>
            }
          />
          <Route
            path="orders/:id"
            element={
              <RequireRole roles={['CUSTOMER']}>
                <Shop page="order" />
              </RequireRole>
            }
          />
          <Route path="categories" element={<Shop page="categories" />} />
          <Route path="account" element={CUSTOMER_ONLY(<Shop page="account" />)} />
          <Route path="account/profile" element={CUSTOMER_ONLY(<Shop page="profile" />)} />
          <Route path="account/addresses" element={CUSTOMER_ONLY(<Shop page="addresses" />)} />
          <Route path="account/coins" element={CUSTOMER_ONLY(<Shop page="coins" />)} />
          <Route path="account/settings" element={CUSTOMER_ONLY(<Shop page="settings" />)} />
          <Route path="help" element={<Shop page="help" />} />
          <Route path="terms" element={<Shop page="terms" />} />
          <Route path="privacy" element={<Shop page="privacy" />} />
          <Route path="about" element={<Shop page="about" />} />
          <Route
            path="notifications"
            element={
              <RequireRole roles={['CUSTOMER']}>
                <Shop page="notifications" />
              </RequireRole>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
