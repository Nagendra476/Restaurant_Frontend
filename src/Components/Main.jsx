import { Routes,Route } from 'react-router-dom';
import React from 'react';
import Categories from './Categories';
import '@fortawesome/fontawesome-free/css/all.min.css';
import Footer from './Footer';
import AboutUs from "./AboutUs";
import Careers from "./Careers";
import Blog from "./Blog";
import HelpCenter from "./HelpCenter";
import ContactUs from "./ContactUs";
import PrivacyPolicy from "./PrivacyPolicy";
import Register from "./Register";
import Login from "./Login";
import Logout from './Logout';
import UploadCategories from './UploadCategories';
import CartSummary from './CartSummary';  
import Changeaddress from './Changeaddress';
import Paymentpage from './Paymentpage';
import AddAddressForm from './Address';
import Profits from "./Profits";
import LandingPage from './LandingPage';
import Orders from './Orders';
import Profile from './Profile';
import OrdersPage from './OrdersPage';
import AllOrders from './AllOrders';
import FloatingChatbot from './FloatingChatbot';
import FoodDetails from './FoodDetails';
import PaymentSuccess from './PaymentSuccess';
import PaymentFailure from './PaymentFailure';
import OrderDetails from './OrderDetails';
{/*
{/*
import PopularSection from './Components/PopularSection';
import AppPromo from './Components/AppPromo';
import Footer from './Components/Footer';
*/}
function App() {
  return (
    
    <div className="App font-sans">
      <div className="flex-grow">
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/cart" element={<CartSummary />} />
            <Route path="/upload" element={<UploadCategories />} />
            <Route path="/view" element={<Categories />} />
            <Route path="/food/:id" element={<FoodDetails />} />
            <Route path="/register" element={<Register />} />
            <Route path="/login" element={<Login />} />   
            <Route path="/about-us" element={<AboutUs />} />
            <Route path="/careers" element={<Careers />} />
            <Route path="/blog" element={<Blog />} />
            <Route path="/help-center" element={<HelpCenter />} />
            <Route path="/contact-us" element={<ContactUs />} />
            <Route path="/privacy-policy" element={<PrivacyPolicy />} />
            <Route path="/about" element={<AboutUs />} />
            <Route path='/profit' element={<Profits/>} />
            <Route path='/logout' element={<Logout/>} />
            <Route path='/payment' element={<Paymentpage/>}/>
            <Route path='/checkout' element={<Paymentpage/>}/>
            <Route path='/payment/success' element={<PaymentSuccess/>}/>
            <Route path='/payment/failure' element={<PaymentFailure/>}/>
            <Route path='/address' element={<AddAddressForm/>}/>
            <Route path='/profile' element={<Profile/>}/>
            <Route path='/orders' element={<OrdersPage/>}/>
            <Route path='/orders/:id' element={<OrderDetails/>}/>
            <Route path='/Allorders' element={<AllOrders/>}/>


          </Routes>  
      </div>

      <FloatingChatbot />

      {/*
      <PopularSection />
      <AppPromo />
      +
      */}
      
    </div>
  );
}

export default App;
