import { useNavigate, useLocation } from "react-router-dom";
import api from "../utils/api";
import { useEditPersonalTransactionStates } from "../hooks/edit-personal-transaction/useEditPersonalTransactionStates";
import { useInitEffects, useSave } from "../controllers/edit-personal-transaction";
import {
  SuccessOverlay,
  ErrorOverlay,
  Header,
  ExpenseForm,
  BackgroundFx,
} from "../components/edit-personal-transaction";

const handleScrollTop = () => {
  window.scrollTo({
    top: 0,
    left: 0,
    behavior: "smooth",
  });
};

/**
 * Edit Personal Transaction page (refactored).
 *
 * The page owns only state + wiring; every piece of UI lives in
 * `components/edit-personal-transaction/` and every behavior in
 * `controllers/edit-personal-transaction/`.
 */
const EditPersonalTransaction = () => {
  const navigate = useNavigate();
  const { state } = useLocation();
  const originalExpense = state?.originalExpense;

  const { useFormState, useOverlayState, useLoadingState } =
    useEditPersonalTransactionStates();

  const { form, setForm } = useFormState;

  const { successOverlay, setSuccessOverlay, errorOverlay, setErrorOverlay } =
    useOverlayState;

  const { isLoading, setIsLoading } = useLoadingState;

  const { handleSave } = useSave(
    api,
    originalExpense,
    form,
    navigate,
    setIsLoading,
    setSuccessOverlay,
    setErrorOverlay
  );

  useInitEffects(handleScrollTop, originalExpense, navigate, setForm);

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 font-sans selection:bg-indigo-500/30 flex flex-col relative overflow-hidden">
      <SuccessOverlay successOverlay={successOverlay} form={form} />

      <ErrorOverlay errorOverlay={errorOverlay} setErrorOverlay={setErrorOverlay} />

      <BackgroundFx />

      <div className="relative z-10 w-full max-w-xl mx-auto flex flex-col h-full flex-1 p-4 sm:p-6 lg:p-8">
        <Header navigate={navigate} />

        <ExpenseForm
          form={form}
          setForm={setForm}
          handleSave={handleSave}
          isLoading={isLoading}
        />
      </div>
    </div>
  );
};

export default EditPersonalTransaction;
