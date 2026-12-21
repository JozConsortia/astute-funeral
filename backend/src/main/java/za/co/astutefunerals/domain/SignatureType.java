package za.co.astutefunerals.domain;

/** How an application was signed. An application with no signature yet has none. */
public enum SignatureType implements Labelled {

	/** Drawn on screen with a finger, stylus or mouse: online, or on a staff device with the client present. */
	DRAWN("Signed on screen"),

	/** A photo or scan of a paper form the client signed by hand, uploaded by staff. */
	PAPER("Signed paper form");

	private final String label;

	SignatureType(String label) {
		this.label = label;
	}

	@Override
	public String label() {
		return label;
	}

}
