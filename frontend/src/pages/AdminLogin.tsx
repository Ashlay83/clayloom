import {useState ,type ChangeEvent} from 'react';
import {Navigate, useNavigate,useLocation  } from 'react-router-dom';
import {useMutation} from '@tanstack/react-query';
import {login,InvalidCredentialsError} from '../services/auth';
import {useAuth} from '../context/AuthContext';


function getRedirectPath(state: unknown): string {
  if (
    typeof state === 'object' &&
    state !== null &&
    'from' in state &&
    typeof state.from === 'string' &&
    state.from.startsWith('/admin') &&
    !state.from.startsWith('/admin/login')
  ) {
    return state.from;
  }
  return '/admin';
}

function AdminLogin(){
    const {user, signIn} =useAuth();
    const navigate = useNavigate();

    const[username, setUsername]=useState('');
    const[password, setPassword]=useState('');

    const location = useLocation();
    const redirectTo = getRedirectPath(location.state);

    const loginMutation=useMutation({
        mutationFn:login,
        onSuccess:(data)=>{
            signIn(data);
            navigate(redirectTo, { replace: true });   
        },
        onError:()=>{
            setPassword('')
        },
    });

    if(user){
        return <Navigate to={redirectTo} replace />;   // the already-logged-in check
    }

    const handleSubmit =(event:ChangeEvent<HTMLFormElement>)=>{
        event.preventDefault();
        loginMutation.mutate({username:username.trim(),password})
    }

    return(
        <section>
      <h1>Admin login</h1>

      <form onSubmit={handleSubmit}>
        <div>
          <label htmlFor="username">Username</label>
          <input
            id="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete="username"
            required
          />
        </div>

        <div>
          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            required
          />
        </div>

        <button type="submit" disabled={loginMutation.isPending}>
          {loginMutation.isPending ? 'Logging in…' : 'Log in'}
        </button>
      </form>

      {loginMutation.isError && (
        <p className="field-error" role="alert">
          {loginMutation.error instanceof InvalidCredentialsError
            ? 'Wrong username or password.'
            : 'Something went wrong. Please try again.'}
        </p>
      )}
    </section>
    )

}

export default AdminLogin;