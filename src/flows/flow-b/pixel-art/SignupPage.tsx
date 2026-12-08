import { useState } from 'react'
import type { PageProps } from '../../../prototype/registry'
import productLogo from '../../../assets/pixel-art/login/product-logo.svg'
import tnqtechLogo from '../../../assets/pixel-art/login/tnqtech.svg'
import visibilityIcon from '../../../assets/pixel-art/login/visibility.svg'
import pixelSanta from '../../../assets/pixel-art/login/santa-figma.gif'
import '../../../styles/login-layout.css'
import './SignupPage.css'

export default function SignupPage({ onNavigate }: PageProps) {
  const [showPassword, setShowPassword] = useState(false)

  return (
    <div className="login-shell pixel-login">
      <div className="login-shell__content">
        <div className="login-shell__layer">
          <img
            className="login-shell__brand-logo"
            src={productLogo}
            alt="Publisher Central"
            width={170}
            height={49}
            draggable={false}
          />

          <div className="login-shell__card-slot">
            <img
              className="pixel-login__santa"
              src={pixelSanta}
              alt=""
              width={147}
              height={178}
              draggable={false}
            />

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
          </div>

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
