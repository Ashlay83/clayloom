import { Navigate,Outlet,useLocation } from "react-router-dom";
import {useAuth}from '../context/AuthContext';

function ProtectedRoute(){
    const {user}=useAuth();
    const location = useLocation();

    if(!user){
        return(
            <Navigate
            to="/admin/login"
            replace
            state={{from:location.pathname+location.search}}
            />
        );

        
    }
    return <Outlet/>;

}

export default ProtectedRoute;