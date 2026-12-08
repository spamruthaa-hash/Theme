import { useState } from 'react'
import type { PageProps } from '../../../prototype/registry'
import tnqtechLogo from '../../../assets/dot-matrix/login/tnqtech.svg'
import visibilityIcon from '../../../assets/dot-matrix/login/visibility.svg'
import LoginAmbiance from './LoginAmbiance'
import PublisherLogo from './PublisherLogo'
import '../../../styles/login-layout.css'
import './SignupPage.css'

export default function SignupPage({ onNavigate }: PageProps) {
  const [showPassword, setShowPassword] = useState(false)

  return (
    <div className="login-shell login-screen">
      <LoginAmbiance />

      <div className="login-shell__content">
        <div className="login-shell__layer">
          <PublisherLogo />

          <form
            className="login-shell__card"
            onSubmit={(event) => {
              event.preventDefault()
              onNavigate('loader')
            }}
          >
            <h1 className="login-shell__title">Login</h1>

            <div className="login-shell__fields">
              <label className="login-shell__field">
                <span className="login-shell__label">Email Address</span>
                <input
                  className="login-shell__input"
                  type="email"
                  name="email"
                  placeholder="Enter Email"
                  autoComplete="email"
                />
              </label>

              <label className="login-shell__field">
                <span className="login-shell__label">Password</span>
                <span className="login-shell__control">
                  <input
                    className="login-shell__input login-shell__input--password"
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    placeholder="Enter Password"
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    className="login-shell__visibility"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword((value) => !value)}
                  >
                    <img src={visibilityIcon} alt="" width={20} height={20} />
                  </button>
                </span>
              </label>
            </div>

            <button type="submit" className="login-shell__submit">
              Login
            </button>
          </form>

          <p className="login-shell__footer">
            <span>A</span>
            <img src={tnqtechLogo} alt="TNQTECH" className="login-shell__tnq" />
            <span>PRODUCT</span>
          </p>
        </div>
      </div>
    </div>
  )
}
