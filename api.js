// API wrapper connecting to backend server
const API_BASE_URL = 'http://localhost:5000/api';

const api = (function(){
  // Helper function for making fetch requests
  async function fetchAPI(endpoint, options = {}){
    const token = localStorage.getItem('jk_auth_token');
    const config = {
      headers: {
        'Content-Type': 'application/json',
        ...(token && { 'Authorization': `Bearer ${token}` })
      },
      ...options
    };
    
    const response = await fetch(`${API_BASE_URL}${endpoint}`, config);
    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(data.message || 'Something went wrong');
    }
    
    return data;
  }

  async function register(user){
    // user: {name, email, password}
    const data = await fetchAPI('/auth/register', {
      method: 'POST',
      body: JSON.stringify(user)
    });
    
    // Auto-login after registration
    localStorage.setItem('jk_auth_token', data.token);
    localStorage.setItem('jk_logged_in', '1');
    localStorage.setItem('jk_user_email', data.user.email);
    localStorage.setItem('jk_user_role', data.user.role || 'individual');
    
    return {ok:true, user: data.user};
  }

  async function login(email, password){
    const data = await fetchAPI('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
    
    localStorage.setItem('jk_auth_token', data.token);
    localStorage.setItem('jk_logged_in', '1');
    localStorage.setItem('jk_user_email', data.user.email);
    localStorage.setItem('jk_user_role', data.user.role || 'individual');
    
    return {ok:true, user: data.user};
  }

  async function getProducts(){
    const products = await fetchAPI('/products', {
      method: 'GET'
    });
    return {ok:true, products};
  }

  async function placeOrder(order){
    // order: {items, total, email}
    const data = await fetchAPI('/orders', {
      method: 'POST',
      body: JSON.stringify(order)
    });
    return {ok:true, orderId: data.orderId || data._id};
  }

  async function submitDealerRequest(req){
    // Dealer requests handled locally for now
    let reqs = JSON.parse(localStorage.getItem('jk_dealer_requests')||'[]');
    req.id = 'REQ-'+(reqs.length+1).toString().padStart(4,'0');
    req.status = 'pending';
    req.date = new Date().toLocaleString();
    reqs.push(req);
    localStorage.setItem('jk_dealer_requests', JSON.stringify(reqs));
    return {ok:true, id:req.id};
  }

  // Legacy functions for backward compatibility
  async function registerLegacy(user){
    return register(user);
  }

  async function loginLegacy(email){
    // Fallback to local storage for demo purposes if backend unavailable
    try {
      return await login(email, 'demo');
    } catch(e) {
      // Fallback to local storage
      let users = JSON.parse(localStorage.getItem('jk_users')||'[]');
      let u = users.find(x=>x.email===email);
      if(u) return {ok:true, user:u};
      return {ok:true, user:{email:email,name:'Guest',role:'individual'}};
    }
  }

  return {register,login,getProducts,placeOrder,submitDealerRequest, registerLegacy, loginLegacy};
})();

// Export for modules if needed
if(typeof module !== 'undefined') module.exports = api;
