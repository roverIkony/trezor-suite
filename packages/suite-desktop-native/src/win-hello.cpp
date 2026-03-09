#include <napi.h>
#include <Windows.h>
#include <string>
#include <thread>
#include <mutex>
#include <atomic>
#include <future>
#include <chrono>
#include <winrt/Windows.Foundation.h>
#include <winrt/Windows.Security.Credentials.UI.h>

#pragma comment(lib, "runtimeobject.lib")
#pragma comment(lib, "ole32.lib")

using namespace winrt;
using namespace Windows::Security::Credentials::UI;
using namespace std::chrono;

Napi::Value isHelloAvailable(const Napi::CallbackInfo& info) {
    try {
        std::atomic<bool> isAvailable(false);
        std::atomic<bool> threadCompleted(false);
        std::exception_ptr threadException = nullptr;
        std::string errorMessage;
        UserConsentVerifierAvailability availabilityStatus = UserConsentVerifierAvailability::DeviceNotPresent;
        
        std::thread staThread([&isAvailable, &threadCompleted, &threadException, &errorMessage, &availabilityStatus]() {
            try {
                winrt::init_apartment(winrt::apartment_type::single_threaded);
                availabilityStatus = UserConsentVerifier::CheckAvailabilityAsync().get();
                isAvailable = (availabilityStatus == UserConsentVerifierAvailability::Available);
                
                if (!isAvailable) {
                    switch (availabilityStatus) {
                        case UserConsentVerifierAvailability::DeviceNotPresent:
                            errorMessage = "Windows Hello hardware is not present on this device";
                            break;
                        case UserConsentVerifierAvailability::NotConfiguredForUser:
                            errorMessage = "Windows Hello is not configured for the current user";
                            break;
                        case UserConsentVerifierAvailability::DisabledByPolicy:
                            errorMessage = "Windows Hello is disabled by policy";
                            break;
                        default:
                            errorMessage = "Windows Hello is not available on this system";
                            break;
                    }
                }
                
                winrt::uninit_apartment();
                threadCompleted = true;
            }
            catch (const winrt::hresult_error& ex) {
                errorMessage = winrt::to_string(ex.message());
                threadException = std::current_exception();
                try { winrt::uninit_apartment(); } catch (...) {}
            }
            catch (const std::exception& ex) {
                errorMessage = ex.what();
                threadException = std::current_exception();
                try { winrt::uninit_apartment(); } catch (...) {}
            }
            catch (...) {
                errorMessage = "Unknown error occurred while checking Windows Hello availability";
                threadException = std::current_exception();
                try { winrt::uninit_apartment(); } catch (...) {}
            }
        });
        
        staThread.join();
        
        if (!threadCompleted) {
            Napi::Error::New(info.Env(), "Thread did not complete successfully").ThrowAsJavaScriptException();
            return info.Env().Undefined();
        }
        
        if (!isAvailable) {
            Napi::Error::New(info.Env(), errorMessage).ThrowAsJavaScriptException();
            return info.Env().Undefined();
        }
        
        return Napi::Boolean::New(info.Env(), true);
    }
    catch (const winrt::hresult_error& ex) {
        Napi::Error::New(info.Env(), std::string("WinRT Error: ") + winrt::to_string(ex.message())).ThrowAsJavaScriptException();
        return info.Env().Undefined();
    }
    catch (const std::exception& ex) {
        Napi::Error::New(info.Env(), std::string("Error: ") + ex.what()).ThrowAsJavaScriptException();
        return info.Env().Undefined();
    }
    catch (...) {
        Napi::Error::New(info.Env(), "Unknown error occurred").ThrowAsJavaScriptException();
        return info.Env().Undefined();
    }
}

Napi::String requestHello(const Napi::CallbackInfo& info) {
    try {
        std::string message = "Verify your identity";
        if (info.Length() > 0 && info[0].IsString()) {
            message = info[0].As<Napi::String>();
        }
        
        winrt::hstring promptMessage = winrt::to_hstring(message);
        std::string resultString = "Error";
        std::atomic<bool> threadCompleted(false);
        std::exception_ptr threadException = nullptr;
        
        AllowSetForegroundWindow(ASFW_ANY);
        
        // One-shot thread: wait for the credential dialog to appear, bring it
        // to front once using a brief HWND_TOPMOST, then immediately remove
        // the topmost flag so the user can click away to other windows.
        // No monitor loop (that locks focus), no keybd_event (breaks PIN input),
        // no AttachThreadInput/SetFocus/EnableWindow (interferes with input).
        std::thread elevateOnceThread([]() {
            HWND helloWindow = NULL;
            for (int i = 0; i < 30; i++) {
                Sleep(100);
                helloWindow = FindWindowW(L"Credential Dialog Xaml Host", NULL);
                if (helloWindow != NULL && IsWindow(helloWindow)) {
                    break;
                }
            }
            if (helloWindow == NULL) return;
            
            // Brief HWND_TOPMOST to force above Electron window, then remove it.
            // After z-order is settled, call SetForegroundWindow once so the
            // dialog gets keyboard focus (needed when Electron is still active,
            // e.g. Settings toggle). No monitor loop, no keybd_event.
            SetWindowPos(helloWindow, HWND_TOPMOST, 0, 0, 0, 0,
                        SWP_NOMOVE | SWP_NOSIZE | SWP_NOACTIVATE);
            Sleep(50);
            SetWindowPos(helloWindow, HWND_NOTOPMOST, 0, 0, 0, 0,
                        SWP_NOMOVE | SWP_NOSIZE | SWP_NOACTIVATE);
            SetForegroundWindow(helloWindow);
        });
        
        std::thread staThread([promptMessage, &resultString, &threadCompleted, &threadException]() {
            try {
                winrt::init_apartment(winrt::apartment_type::single_threaded);
                auto availabilityResult = UserConsentVerifier::CheckAvailabilityAsync().get();
                
                if (availabilityResult != UserConsentVerifierAvailability::Available) {
                    switch (availabilityResult) {
                        case UserConsentVerifierAvailability::DeviceNotPresent:
                            resultString = "DeviceNotPresent";
                            break;
                        case UserConsentVerifierAvailability::NotConfiguredForUser:
                            resultString = "NotConfiguredForUser";
                            break;
                        case UserConsentVerifierAvailability::DisabledByPolicy:
                            resultString = "DisabledByPolicy";
                            break;
                        default:
                            resultString = "NotAvailable";
                            break;
                    }
                }
                else {
                    UserConsentVerificationResult verificationResult = 
                        UserConsentVerifier::RequestVerificationAsync(promptMessage).get();
                    
                    switch (verificationResult) {
                        case UserConsentVerificationResult::Verified:
                            resultString = "Success";
                            break;
                        case UserConsentVerificationResult::DeviceNotPresent:
                            resultString = "DeviceNotPresent";
                            break;
                        case UserConsentVerificationResult::NotConfiguredForUser:
                            resultString = "NotConfiguredForUser";
                            break;
                        case UserConsentVerificationResult::DisabledByPolicy:
                            resultString = "DisabledByPolicy";
                            break;
                        case UserConsentVerificationResult::DeviceBusy:
                            resultString = "DeviceBusy";
                            break;
                        case UserConsentVerificationResult::RetriesExhausted:
                            resultString = "RetriesExhausted";
                            break;
                        case UserConsentVerificationResult::Canceled:
                            resultString = "Canceled";
                            break;
                        default:
                            resultString = "Error";
                            break;
                    }
                }
                
                winrt::uninit_apartment();
                threadCompleted = true;
            }
            catch (const winrt::hresult_error& ex) {
                try { winrt::uninit_apartment(); } catch (...) {}
                threadException = std::current_exception();
            }
            catch (...) {
                try { winrt::uninit_apartment(); } catch (...) {}
                threadException = std::current_exception();
            }
        });
        
        staThread.join();
        elevateOnceThread.join();
        
        if (threadException) {
            try {
                std::rethrow_exception(threadException);
            }
            catch (const winrt::hresult_error& ex) {
                return Napi::String::New(info.Env(), std::string("Error: ") + winrt::to_string(ex.message()));
            }
            catch (const std::exception& ex) {
                return Napi::String::New(info.Env(), std::string("Error: ") + ex.what());
            }
            catch (...) {
                return Napi::String::New(info.Env(), "Unknown error");
            }
        }
        
        if (!threadCompleted) {
            return Napi::String::New(info.Env(), "Thread did not complete successfully");
        }
        
        return Napi::String::New(info.Env(), resultString);
    }
    catch (const std::exception& ex) {
        return Napi::String::New(info.Env(), std::string("Error: ") + ex.what());
    }
    catch (...) {
        return Napi::String::New(info.Env(), "Unknown error");
    }
}


