import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import HomePage from './pages/HomePage';
import TopicsPage from './pages/TopicsPage';
import TopicComparePage from './pages/TopicComparePage';
import AdminLogin from './pages/admin/AdminLogin';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminImages from './pages/admin/AdminImages';
import AdminCategories from './pages/admin/AdminCategories';
import AdminTopics from './pages/admin/AdminTopics';
import AdminSettings from './pages/admin/AdminSettings';
import AdminLayout from './pages/admin/AdminLayout';

export default function App() {
  return (
    <BrowserRouter>
      <Navbar />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/topics" element={<TopicsPage />} />
        <Route path="/topics/:id" element={<TopicComparePage />} />
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<AdminDashboard />} />
          <Route path="images" element={<AdminImages />} />
          <Route path="categories" element={<AdminCategories />} />
          <Route path="topics" element={<AdminTopics />} />
          <Route path="settings" element={<AdminSettings />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
