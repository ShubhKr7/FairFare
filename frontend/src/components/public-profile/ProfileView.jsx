import TopNavigation from "./TopNavigation";
import ProfileCard from "./ProfileCard";
import PhotoLightbox from "./PhotoLightbox";

// Layout container that composes every visible part of the main profile view
const ProfileView = (props) => (
  <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4 font-sans text-slate-200">
    <TopNavigation
      onBackClick={props.onBackClick}
      onShareClick={props.onShareClick}
    />

    <ProfileCard
      profilePhotoUrl={props.profilePhotoUrl}
      username={props.username}
      email={props.email}
      onShowPhotoToggle={props.onShowPhotoToggle}
      onCopy={props.onCopy}
      currentUserId={props.currentUserId}
      userId={props.userId}
      isFriend={props.isFriend}
      requestSent={props.requestSent}
      onPrimaryAction={props.onPrimaryAction}
      fromTransactions={props.fromTransactions}
    />

    <PhotoLightbox
      showPhoto={props.showPhoto}
      profilePhotoUrl={props.profilePhotoUrl}
      onClose={props.onClosePhoto}
    />
  </div>
);

export default ProfileView;
