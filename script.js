document.addEventListener('DOMContentLoaded', () => {
    const signInRadio = document.getElementById('tab-signin');
    const signUpRadio = document.getElementById('tab-signup');
    const nameField = document.getElementById('name-field');
    const formTitle = document.querySelector('h1');
    const formSubtitle = document.querySelector('.text-center p');
    const form = document.getElementById('auth-form');
    const submitBtn = document.getElementById('submit-btn');
    const formMessage = document.getElementById('form-message');
    const rememberMeInput = document.getElementById('remember-me');
    const rememberWrap = document.getElementById('remember-wrap');

    const fields = {
        fullname: {
            input: document.getElementById('fullname'),
            error: document.getElementById('fullname-error')
        },
        email: {
            input: document.getElementById('email'),
            error: document.getElementById('email-error')
        },
        password: {
            input: document.getElementById('password'),
            error: document.getElementById('password-error')
        }
    };

    const passwordRules = document.getElementById('password-rules');
    const togglePasswordBtn = document.getElementById('toggle-password');
    const signupEndpoint =
        (window.AUTH_CONFIG && window.AUTH_CONFIG.signupEndpoint) ||
        'http://localhost:5001/api/auth/signup';
    const signinEndpoint =
        (window.AUTH_CONFIG && window.AUTH_CONFIG.signinEndpoint) ||
        'http://localhost:5001/api/auth/signin';

    const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const STRONG_PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).{8,}$/;

    function isSignupMode() {
        return signUpRadio && signUpRadio.checked;
    }

    function setFieldError(fieldKey, message) {
        const field = fields[fieldKey];
        if (!field) {
            return;
        }

        if (message) {
            field.error.textContent = message;
            field.error.classList.remove('hidden');
            field.input.classList.add('border-red-500', 'focus:border-red-500', 'focus:ring-red-200');
            field.input.setAttribute('aria-invalid', 'true');
        } else {
            field.error.textContent = '';
            field.error.classList.add('hidden');
            field.input.classList.remove('border-red-500', 'focus:border-red-500', 'focus:ring-red-200');
            field.input.removeAttribute('aria-invalid');
        }
    }

    function clearAllFieldErrors() {
        setFieldError('fullname', '');
        setFieldError('email', '');
        setFieldError('password', '');
    }

    function setFormMessage(type, message) {
        if (!formMessage) {
            return;
        }

        formMessage.textContent = message;
        formMessage.classList.remove('hidden', 'bg-red-100', 'text-red-700', 'bg-green-100', 'text-green-700');

        if (type === 'error') {
            formMessage.classList.add('bg-red-100', 'text-red-700');
        } else {
            formMessage.classList.add('bg-green-100', 'text-green-700');
        }
    }

    function clearFormMessage() {
        if (!formMessage) {
            return;
        }

        formMessage.textContent = '';
        formMessage.classList.add('hidden');
        formMessage.classList.remove('bg-red-100', 'text-red-700', 'bg-green-100', 'text-green-700');
    }

    function validateSignupInputs() {
        const values = {
            fullname: fields.fullname.input.value.trim(),
            email: fields.email.input.value.trim(),
            password: fields.password.input.value
        };

        let isValid = true;

        if (!values.fullname) {
            setFieldError('fullname', 'Full name is required.');
            isValid = false;
        }

        if (!values.email) {
            setFieldError('email', 'Email address is required.');
            isValid = false;
        } else if (!EMAIL_REGEX.test(values.email)) {
            setFieldError('email', 'Enter a valid email format (example@domain.com).');
            isValid = false;
        }

        if (!values.password) {
            setFieldError('password', 'Password is required.');
            isValid = false;
        } else if (!STRONG_PASSWORD_REGEX.test(values.password)) {
            setFieldError('password', 'Password must be at least 8 characters with uppercase, lowercase, number, and special character.');
            isValid = false;
        }

        return {
            isValid,
            values
        };
    }

    function validateSigninInputs() {
        const values = {
            email: fields.email.input.value.trim(),
            password: fields.password.input.value
        };

        let isValid = true;

        if (!values.email) {
            setFieldError('email', 'Email address is required.');
            isValid = false;
        } else if (!EMAIL_REGEX.test(values.email)) {
            setFieldError('email', 'Enter a valid email format (example@domain.com).');
            isValid = false;
        }

        if (!values.password) {
            setFieldError('password', 'Password is required.');
            isValid = false;
        }

        return {
            isValid,
            values
        };
    }

    function toggleAuthMode() {
        clearAllFieldErrors();
        clearFormMessage();

        if (isSignupMode()) {
            nameField.classList.remove('hidden');
            nameField.classList.add('animate-fade-in');
            passwordRules.classList.remove('hidden');

            // "Remember me" is a sign-in feature only.
            if (rememberWrap) {
                rememberWrap.classList.add('hidden');
            }
            if (rememberMeInput) {
                rememberMeInput.checked = false;
            }

            formTitle.textContent = 'Create Account';
            formSubtitle.textContent = 'Please enter your details to sign up.';
            submitBtn.textContent = 'Sign Up';
        } else {
            nameField.classList.add('hidden');
            nameField.classList.remove('animate-fade-in');
            passwordRules.classList.add('hidden');

            if (rememberWrap) {
                rememberWrap.classList.remove('hidden');
            }

            formTitle.textContent = 'Welcome Back';
            formSubtitle.textContent = 'Please enter your details to sign in.';
            submitBtn.textContent = 'Continue';
        }
    }

    async function createAccount(payload) {
        const response = await fetch(signupEndpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload)
        });

        const responseBody = await response.json().catch(() => ({}));

        if (!response.ok) {
            throw new Error(responseBody.message || 'Registration failed. Please try again.');
        }

        return responseBody;
    }

    async function signIn(payload) {
        const response = await fetch(signinEndpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload)
        });

        const responseBody = await response.json().catch(() => ({}));

        if (!response.ok) {
            const error = new Error(responseBody.message || 'Sign in failed. Please try again.');
            error.status = response.status;
            throw error;
        }

        return responseBody;
    }

    function persistAuthUser(user) {
        const shouldRemember = rememberMeInput && rememberMeInput.checked;

        if (shouldRemember) {
            localStorage.setItem('authUser', JSON.stringify(user));
            sessionStorage.removeItem('authUser');
            return;
        }

        sessionStorage.setItem('authUser', JSON.stringify(user));
        localStorage.removeItem('authUser');
    }

    function attachRealtimeValidation() {
        Object.keys(fields).forEach((fieldKey) => {
            const field = fields[fieldKey];
            if (!field || !field.input) {
                return;
            }

            field.input.addEventListener('input', () => {
                if (!isSignupMode()) {
                    return;
                }

                if (field.input.value.trim()) {
                    setFieldError(fieldKey, '');
                }
            });
        });
    }

    if (togglePasswordBtn && fields.password.input) {
        togglePasswordBtn.addEventListener('click', () => {
            const passwordInput = fields.password.input;
            const icon = togglePasswordBtn.querySelector('span');
            const isHidden = passwordInput.type === 'password';

            passwordInput.type = isHidden ? 'text' : 'password';
            if (icon) {
                icon.textContent = isHidden ? 'visibility' : 'visibility_off';
            }
        });
    }

    if (signInRadio && signUpRadio) {
        signInRadio.addEventListener('change', toggleAuthMode);
        signUpRadio.addEventListener('change', toggleAuthMode);
    }

    attachRealtimeValidation();
    toggleAuthMode();

    if (form) {
        form.addEventListener('submit', async (event) => {
            event.preventDefault();
            clearAllFieldErrors();
            clearFormMessage();

            if (!isSignupMode()) {
                const signinValidation = validateSigninInputs();
                if (!signinValidation.isValid) {
                    setFormMessage('error', 'Please fix the highlighted fields and try again.');
                    return;
                }

                submitBtn.disabled = true;
                submitBtn.textContent = 'Signing in...';

                try {
                    const result = await signIn({
                        email: signinValidation.values.email,
                        password: signinValidation.values.password
                    });

                    if (result && result.user) {
                        persistAuthUser(result.user);
                    }

                    window.location.href = 'index.html';
                } catch (error) {
                    if (error && error.status === 401) {
                        setFormMessage('error', 'Invalid email or password.');
                    } else {
                        setFormMessage('error', error.message || 'Unable to sign in right now.');
                    }
                } finally {
                    submitBtn.disabled = false;
                    submitBtn.textContent = 'Continue';
                }

                return;
            }

            const validation = validateSignupInputs();
            if (!validation.isValid) {
                setFormMessage('error', 'Please fix the highlighted fields and try again.');
                return;
            }

            submitBtn.disabled = true;
            submitBtn.textContent = 'Creating account...';

            try {
                const payload = {
                    fullName: validation.values.fullname,
                    email: validation.values.email,
                    password: validation.values.password
                };

                const result = await createAccount(payload);
                setFormMessage(
                    'success',
                    result.message || 'Sign up successful. Your account is ready. Please sign in.'
                );

                form.reset();
                toggleAuthMode();
                signUpRadio.checked = true;
                setFormMessage(
                    'success',
                    result.message || 'Sign up successful. Your account is ready. Please sign in.'
                );
            } catch (error) {
                setFormMessage('error', error.message || 'Unable to create account right now.');
            } finally {
                submitBtn.disabled = false;
                submitBtn.textContent = 'Sign Up';
            }
        });
    }
});
